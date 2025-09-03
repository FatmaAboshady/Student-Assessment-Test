import { Injectable } from '@angular/core';
import { FirestoreAutoIncrementId } from '@custom/apis/firestore-auto-increment-id.service';
import { Client } from '@custom/models/client';
import { Student } from '@custom/models/student';
import { AppObserverService } from '@custom/services/app-observer.service';
import { DatasourcesService } from '@custom/services/datasources.service';
import { CustomUtils } from '@custom/utils';
import { BehaviorSubject, firstValueFrom, retry } from 'rxjs';
import { PlacementAnswer, PlacementQuestion, PlacementQuiz, QuestionMetaData, StartPoint } from '../models/questions/placement-question';
import * as Questions  from '../models/questions/index';
import { PlacementProgress } from '../models/questions/placement-progress';
import * as moment from 'moment';
import _ from 'lodash';
import { FormArray, FormControl, FormControlName } from '@angular/forms';
import { AssessmentHooksService } from './assessment-hooks.service';
@Injectable({
  providedIn: 'root'
})
export class AssessmentService {
  clientStudents: BehaviorSubject <Array<Student>> = new BehaviorSubject([]);
  newClientStudentData: BehaviorSubject <Student> = new BehaviorSubject(null);

  placementProgress = new BehaviorSubject<PlacementProgress[]>([]);
  studentAnswers = new BehaviorSubject<PlacementAnswer[]>([]);
  memorizationSyllabus = 'Q.M.B30';
  currentQuestions = new BehaviorSubject<PlacementQuestion[]>([]);
  questionMetaData: QuestionMetaData = {};
  currentStudentIndex = new BehaviorSubject(-1);
  studentAnswer = new BehaviorSubject<PlacementAnswer>(null);
  randomPickedQuestions = [];
  clients = this._datasource.clients;

  client: Client;
  studentsInfo: FormArray;
  alertMessage = new BehaviorSubject<string>(null);
  showAlert = new BehaviorSubject<boolean>(false);
  constructor(
    private _datasource: DatasourcesService,
    private _firestoreAutoIncrementId: FirestoreAutoIncrementId,
    private _appObserver: AppObserverService,
    private _assessmentHooks: AssessmentHooksService
    ) {
      this.placementProgress.subscribe(d=> console.log('-----------', d))
    }


  // get client Prospective students
  async  getClientStudents(_student : Array<string>): Promise<any>
  {
    console.log(_student);
    const students = [];
    for await (const _s of _student || [])
    {console.log(_s)
      const student = await firstValueFrom(this._datasource.getDocument('students', _s));
       if (student && student.status == 'Prospective') students.push(student);
    }

    // this.clientStudents.next(null);
    this.clientStudents.next(students);
    console.log(this.clientStudents);
  }

  async createNewStudents(client: Client, newStudentData: Student): Promise<number>
  {
    const newStudentId = await this._firestoreAutoIncrementId.getNextDocumentId('students');

    if (!newStudentId)
    {
    //   this._appObserver.onFailure('An error occurred, try again');
      this.alertMessage.next('An error occurred, try again');
      throw 'error';
    }
    console.log(newStudentId);
    console.log(client);
    console.log(newStudentData);

    // Emit newStudentData
    newStudentData.firstName = CustomUtils.capitalizeName(newStudentData.firstName);
    newStudentData.lastName  = CustomUtils.capitalizeName(newStudentData.lastName) || '';

    newStudentData.email= client.email.toLowerCase();
    newStudentData.phone1 = client.phone1;
    newStudentData._phone1Country = client._phone1Country;

    // relations
    newStudentData._country = client._country;
    newStudentData._client = client.id+'__'+client.firstName+' '+client.lastName+'__'+client.email+'__'+client.phone1;

    newStudentData.addedBy   = await this._datasource.getCurrentUserName();
    newStudentData.addedDate = Date.now();
    newStudentData.referralCode = 's' + CustomUtils.generateGUID();

    newStudentData.lastUpdatedBy   = await this._datasource.getCurrentUserName();
    newStudentData.lastUpdatedDate = Date.now();

    newStudentData.searchTerms =
    [
      newStudentData.firstName.toLowerCase(),
      newStudentData.lastName.toLowerCase(),
      newStudentData.firstName.toLowerCase()+' '+newStudentData.lastName.toLowerCase(),
      newStudentData.phone1.toString(),
      ...newStudentData.email.split(','),
      newStudentData.referralCode
    ];

    newStudentData.status = 'Prospective';

    // send data to student collection
    await this._datasource.addDocumentById('students', newStudentId, {
      firstName: newStudentData.firstName,
      lastName: newStudentData.lastName,
      email: newStudentData.email,
      phone1: newStudentData.phone1,
      _phone1Country: newStudentData._phone1Country,
      addedBy: newStudentData.addedBy,
      addedDate: newStudentData.addedDate,
      referralCode: newStudentData.referralCode,
      lastUpdatedBy: newStudentData.lastUpdatedBy,
      lastUpdatedDate: newStudentData.lastUpdatedDate,
      searchTerms: newStudentData.searchTerms,
      status: newStudentData.status,
      _country: newStudentData._country,
      _client: newStudentData._client,

    })
    .then(async documentId =>
      {
      this._datasource.subscribeToStudentsDatasource([documentId], true);
      // this._appObserver.onSuccess('student created !');

      // link student collection with client
      await this._datasource.updateDocumentRelation('clients', client.id, '_students',
                                                 newStudentId+'__'+newStudentData.firstName+' '+newStudentData.lastName, 'add', true)
                         .catch(() => {
                            this.alertMessage.next('Failed to update client relations !');
                            throw 'error';
                        });
      })

      .catch(() => {
            this.alertMessage.next('Failed to create student !');
            throw 'error';
          });

      this.newClientStudentData.next(newStudentData);
      return newStudentId;
  }

  async updateNewStudentData(newStudent: Student, step: number, id?: string): Promise<void>
  {
    //By applying the unary plus operator we convert the Date object to its corresponding timestamp value, which is the number of milliseconds since January 1, 1970
    newStudent.birthDate = +new Date(newStudent.birthDate);
    const newStartDate = newStudent.assessmentData.startDate ? +new Date(newStudent.assessmentData.startDate) : null;

    let item ='';
    if (id && id !== null && id !== undefined) item = id.toString();

    // step determined which data will update
    if (step === 1)
    {
      await this._datasource.updateDocument('students', item, {
        firstName: newStudent.firstName,
        lastName: newStudent.lastName,
        avatar: newStudent.avatar,
        birthDate: newStudent.birthDate,
        gender: newStudent.gender,
        assessmentData: {
          ...newStudent.assessmentData,
          startDate:  newStartDate
        },
        lastUpdatedBy: await this._datasource.getCurrentUserName(),
        lastUpdatedDate: Date.now(),
        // searchTerms: [
        //   newStudent.firstName.toLowerCase(),
        //   newStudent.lastName.toLowerCase(),
        //   newStudent.firstName.toLowerCase() + ' ' + newStudent.lastName.toLowerCase(),
        // ],
      })
         .then(async () => {
          console.log("student updated");
              })
             .catch(() => {
              console.log("faild");
                this.alertMessage.next('Failed to update student data, try again !');
                throw 'Error';
            });
    }
    else if ([2, 3, 4, 8, 10, 11, 12, 13].includes(step))
    {
      this.studentAnswers.next([]);
      await this._datasource.updateDocument('students', item, {
        assessmentData: {
          ...newStudent.assessmentData,
          startDate:  newStartDate
        },
        lastUpdatedBy: await this._datasource.getCurrentUserName(),
        lastUpdatedDate: Date.now(),
        // searchTerms: [
        //   newStudent.firstName.toLowerCase(),
        //   newStudent.lastName.toLowerCase(),
        //   newStudent.firstName.toLowerCase() + ' ' + newStudent.lastName.toLowerCase(),
        // ],
      })
         .then(async () => {
          console.log("student updated");
            // this._appObserver.onSuccess('student updated !');
              })
             .catch(() => {
              console.log("faild");
                this.alertMessage.next('Failed to update student data, try again !');
                throw 'Error';
            });
    }
  }

  setStudentsInfoForm(studentsInfo: FormArray)
  {
    this.studentsInfo = studentsInfo;
  }

  //------------------------------------------------------------
  submitAnswer(): void
  {
    this.studentAnswers.next([...this.studentAnswers.value, this.studentAnswer.value]);
    const subjectIndex = this.placementProgress.value.findIndex(subject=> !subject.syllabus);
    const progress = this.placementProgress.value;
    console.log(this.studentAnswer.value);
    console.log('submit2', subjectIndex, this.placementProgress.value)
    this._assessmentHooks.setAnswers(this.studentAnswer.value, this.currentQuestions.value[0], this.studentsInfo.value[this.currentStudentIndex.value].id, progress[subjectIndex]);
    if (subjectIndex === -1) return;

    if (this.currentQuestions.value[0]?.action === 'Memorization Form') this.setMemorizationSyllabus(subjectIndex, progress);
    
    //Quran Exam
    else if (['QR', 'QM'].some(i=>this.questionMetaData.exam?.id?.includes(i))) 
      this.submitQuranAnswer(subjectIndex, progress);

    //Result => Set Syllabus
    else if (this.studentAnswer.value.action === 'Set Syllabus') this.setSyllabus(subjectIndex, progress);

    //Result => set Syllabus By Age
    else if (this.studentAnswer.value.action === 'Set Syllabus By Age')
      this.setSyllabusByAge(subjectIndex, progress, this.studentAnswer.value.actionValue);

    else if (this.studentAnswer.value.action === 'Set Syllabus By Subject')
      this.setSyllabusBySubject(subjectIndex, progress, this.studentAnswer.value.actionValue);

    //Result => Next Question
    else if (this.studentAnswer.value.action === 'Next Question')
      this.setNextQuestion(this.studentAnswer.value.actionValue);

    //Result => Quiz
    else if (this.studentAnswer.value.action === 'Quiz')
    {
      this.questionMetaData.type = 'Quiz';
      const currentQuiz: PlacementQuiz = Questions.quizzes[this.studentAnswer.value.actionValue];
      this.questionMetaData.quiz = currentQuiz;
      this.questionMetaData.studentScore = 0;

      this.currentQuestions.next(
        Questions.Questions.filter(q=> currentQuiz.questions.includes(q.id))
      );
    }

    //Result => Exam
    else if (this.studentAnswer.value.action === 'Exam')
    {
      this.questionMetaData.type = 'Exam';
      const exam  = Questions.exams[this.studentAnswer.value.actionValue];
      this.questionMetaData.exam = {...exam, answeredQuestion: 0};
      this.questionMetaData.studentScore = 0;

      let questions = [];

      //Exam has specific follow (ARABIC)
      if (exam.flow?.length)
      {
        this.randomPickedQuestions = [];
        console.log(exam.id, 'exam id')
        if(exam.id === 'SecondReadingExam') questions =  this.getReadingExamQuestions(exam.flow[0].group);
        else if (exam.id === 'SecondGrammarExam') questions =  this.getGrammarExamQuestions(exam.flow[0].group);
        else questions =  this.getArabicExamQuestions(exam.flow[0].group);

        this.questionMetaData.exam.currentGroup = exam.flow[0].group;
        this.questionMetaData.exam.flowIndex = 0;
      }
      //Only 1 Group Without shuffled questions
      else if (exam.minQuestions === exam.maxQuestions && exam.groups.length === 1 && exam.groups[0].questionsCount === exam.maxQuestions)
      {
        questions = Questions.Questions.filter(q=> q.id.includes(exam.groups[0].group));
      }
      //Multiple Groups
      else
      {
        const allQuestions = [];
        exam.groups.forEach(group=> allQuestions.push(...Questions.Questions.filter(q=> q.id.includes(group.group))));
        console.log(allQuestions);
        questions = _.shuffle(allQuestions).slice(-1*exam.minQuestions);
      }
      //Multiple Groups min !== max questions
      console.log(questions.length);
      this.currentQuestions.next(questions);
    }

    //Result => Score
    else if (this.studentAnswer.value.action === 'Score')//->
    {
      this.questionMetaData.studentScore += +this.studentAnswer.value.actionValue;

      if (this.questionMetaData.type === 'Exam')
        this.questionMetaData.exam.answeredQuestion += 1;

      if (this.currentQuestions.value.length)
        this.currentQuestions.next(this.currentQuestions.value.shift() && this.currentQuestions.value);


      //Finish Questions
      if (!this.currentQuestions.value.length)//->
      {
        //Quiz?
        if (this.questionMetaData.type === 'Quiz')
        {
          const scorePercent = Math.round(this.questionMetaData.studentScore/this.questionMetaData.quiz.questions.length*100);
          const action = this.questionMetaData.quiz.actions.find(a=> (scorePercent >= a.percentFrom && scorePercent <= a.percentTo));
          console.log(action, scorePercent, this.questionMetaData.quiz);

          if (action.action === 'Set Syllabus') this.setSyllabus(subjectIndex, progress, action.actionValue);
          else if (action.action === 'Next Question') this.setNextQuestion(action.actionValue);
        }

        //Exam?
        else if (this.questionMetaData.type === 'Exam')//->
        {
          const degree = this.questionMetaData.exam.degree || this.questionMetaData.exam.answeredQuestion;
          const scorePercent = Math.round(this.questionMetaData.studentScore/degree*100);
          const action = this.questionMetaData.exam.actions.find(a=> (scorePercent >= a.percentFrom && scorePercent <= a.percentTo));
          console.log('questionMetaData', this.questionMetaData)
          console.log('scorePercent', scorePercent);
          console.log('action', action);

          //specific follow Exam
          if (action?.action === 'Exam' && action?.actionValue === 'ArabicGeneralExam')
          {
            this.questionMetaData.type = 'Exam';
            const exam  = Questions.exams[action.actionValue];
            this.questionMetaData.exam = {...exam, answeredQuestion: 0};
            this.questionMetaData.studentScore = 0;
      
            let questions = [];
      
            this.randomPickedQuestions = [];
            questions =  this.getArabicExamQuestions(exam.flow[0].group);
            this.questionMetaData.exam.currentGroup = exam.flow[0].group;
            this.questionMetaData.exam.flowIndex = 0;
          }
          if (this.questionMetaData.exam.flow?.length)
          {
            const exam = this.questionMetaData.exam;
            console.log(this.questionMetaData.studentScore, exam.id);
            if (
              (this.questionMetaData.studentScore>3 && exam.id === 'ArabicGeneralExam')
              || (this.questionMetaData.studentScore === 2 && exam.id === 'SecondReadingExam')
              || (this.questionMetaData.studentScore === 2 && exam.id === 'SecondGrammarExam')
            )
            {
              this.flowAction(
                exam.id,
                exam.flow[exam.flowIndex].action5,
                exam.flow[exam.flowIndex].actionValue5,
                subjectIndex,
                progress
              );
            }
            else if (
              (this.questionMetaData.studentScore===3 && exam.id === 'ArabicGeneralExam')
              || (this.questionMetaData.studentScore === 1 && exam.id === 'SecondReadingExam')
              || (this.questionMetaData.studentScore === 1 && exam.id === 'SecondGrammarExam')
            )
            {
              this.flowAction(
                exam.id,
                exam.flow[exam.flowIndex].action3,
                exam.flow[exam.flowIndex].actionValue3,
                subjectIndex,
                progress
              );
            }
            else if (
              (this.questionMetaData.studentScore<3 && exam.id === 'ArabicGeneralExam')
              || (this.questionMetaData.studentScore === 0 && exam.id === 'SecondReadingExam')
              || (this.questionMetaData.studentScore === 0 && exam.id === 'SecondGrammarExam')
            )
            {
              this.flowAction(
                exam.id,
                exam.flow[exam.flowIndex].action0,
                exam.flow[exam.flowIndex].actionValue0,
                subjectIndex,
                progress
              );
            }
            this.questionMetaData.studentScore = 0;
          }
          else if (action.action === 'Next Question') this.setNextQuestion(action.actionValue);
          else if (action.action === 'Set Syllabus') this.setSyllabus(subjectIndex, progress, action.actionValue);
          else if (action.action === 'Set Syllabus By Age') this.setSyllabusByAge(subjectIndex, progress, action.actionValue);
          else if (action.action === 'Set Syllabus By Subject') this.setSyllabusBySubject(subjectIndex, progress, action.actionValue);
        }
      }
    }

    //Result => Action By Age
    else if (this.studentAnswer.value.action === 'Action By Age'){
      this.setActionByAge(subjectIndex, progress);
    }

    this.studentAnswer.next(null);
  }
  //----------------------------------------------------------------
  setSyllabus(subjectIndex: number, progress: PlacementProgress[], syllabus?: string): void
  {
    progress[subjectIndex].syllabus = syllabus || this.studentAnswer.value.actionValue;

    //avoid conflict between memorization and recitation
    if (
      syllabus?.includes('Q.R')
      && progress?.some((item) => item?.subject === 'Quran Memorization')
    ){

      if (['Q.R.A1', 'Q.R.Pre1', 'Q.R.Pre2'].includes(syllabus))
      {
        //remove recitation subject
        progress = progress.filter((item) => item.subject !== 'Quran Recitation');
        const memorizationIndex = progress.findIndex((item) => item.subject === 'Quran Memorization');


        //set syllabus for memorization
        if (syllabus === 'Q.R.A1')
          progress[memorizationIndex].syllabus = 'Q.M.Pre2';
        else if (syllabus === 'Q.R.Pre1')
          progress[memorizationIndex].syllabus = 'Q.M.Pre1';
        else if (syllabus === 'Q.R.Pre2')
          progress[memorizationIndex].syllabus = 'Q.M.Pre2';
      }
    }

    //avoid conflict between arabic language and recitation and memorization
    if (
      ['Q.R.Pre1', 'Q.R.Pre2', 'Q.M.Pre1', 'Q.M.Pre2'].includes(syllabus)
      && progress?.some((item) => item?.subject?.includes('Arabic'))
    ){
      //remove arabic subject
      progress = progress.filter((item) => !item.subject.includes('Arabic'));
    }


    this.placementProgress.next(progress);
    this.questionMetaData = {};
    console.log('Set Syllabus', this.placementProgress.value);
  }
  //----------------------------------------------------------------
  setMemorizationSyllabus(subjectIndex: number, progress: PlacementProgress[]): void
  {
    progress[subjectIndex].syllabus = this.memorizationSyllabus;
    this.placementProgress.next(progress);
    this.questionMetaData = {};
    this.memorizationSyllabus = '';
    console.log('Set Syllabus', this.placementProgress.value, this.memorizationSyllabus);
  }
  //----------------------------------------------------------------
  setSyllabusByAge(subjectIndex: number, progress: PlacementProgress[], actionValue?: string): void
  {
    const age = moment().diff(this.studentsInfo.value[this.currentStudentIndex.value].birthDate, 'years');
    const syllabi = JSON.parse(actionValue) as {from: number; to: number; syllabus: string}[];
    const syllabus = syllabi.find(s=> s.from <= age && s.to >= age).syllabus;

    this.setSyllabus(subjectIndex, progress, syllabus);
    // progress[subjectIndex].syllabus = syllabi.find(s=> s.from <= age && s.to >= age).syllabus;
    // this.placementProgress.next(progress);
    // console.log('Set Syllabus By Age', this.placementProgress.value);
    // this.questionMetaData = {};
  }
  //----------------------------------------------------------------
  setSyllabusBySubject(subjectIndex: number, progress: PlacementProgress[], actionValue?: string): void
  {
    const syllabi = JSON.parse(actionValue);
    for (const subject of progress)
    {
      console.log(subject, syllabi);
      if (subject.subject in syllabi)
      {
        subject.syllabus = syllabi[subject.subject];
        if (subject.subject === 'Islamic Studies' && !syllabi[subject.subject])
        {
          const age = moment().diff(this.studentsInfo.value[this.currentStudentIndex.value].birthDate, 'years');
          if (age>8) subject.syllabus = 'ISL.B.A1';
          else subject.syllabus = 'ISL.E.A1';
        }
      }
    }
    // progress[subjectIndex].syllabus = syllabi[progress[subjectIndex].subject];
    this.placementProgress.next(progress);
    console.log('Set Syllabus By Subject', this.placementProgress.value);
    this.questionMetaData = {};
  }
  //----------------------------------------------------------------
  setActionByAge(subjectIndex: number, progress: PlacementProgress[]): void
  {
    const age = moment().diff(this.studentsInfo.value[this.currentStudentIndex.value].birthDate, 'years');
    const actions = JSON.parse(this.studentAnswer.value.actionValue) as {from: number; to: number; action: string; actionValue: string}[];
    const action = actions.find(a=> a.from <= age && a.to >= age);

    if (action.action === 'Set Syllabus') this.setSyllabus(subjectIndex, progress, action.actionValue);
    else if (action.action === 'Next Question') this.setNextQuestion(action.actionValue);
  }
  //-----------------------------------------------------------------
  setNextQuestion(questionId): void
  {
    const question = Questions.Questions.find(q=> q.id === questionId);
    this.currentQuestions.next([question]);
    this.questionMetaData.type = 'Question';
    console.log('Next Question', questionId, Questions);
  }
  //-----------------------------------------------------------------
  setNextGroup(exam, subjectIndex, progress, succeeded: boolean): void
  {
    if (exam.currentGroup === exam.groups[0].group)
        this.setSyllabus(subjectIndex, progress, exam.groups[0].syllabus);

    const currentGroupIndex = exam.groups.findIndex(g=> g.group === exam.currentGroup);
    const startGroupIndex= exam.groups.findIndex(g=> g.group === exam.startGroup);
    const syllabus = exam.groups[currentGroupIndex-1].syllabus;
    console.log(succeeded, currentGroupIndex);

    if (succeeded)
    {
      if (currentGroupIndex >= startGroupIndex) this.setUpperGroup(exam, currentGroupIndex, syllabus, subjectIndex, progress);
      else this.setSyllabus(subjectIndex, progress, syllabus);
    }
    else
    {
      if (currentGroupIndex <= startGroupIndex) this.setLowerGroup(exam, currentGroupIndex, syllabus, subjectIndex, progress);
      else this.setSyllabus(subjectIndex, progress, syllabus);
    }
  }
  //---------------------------------------------------
  setUpperGroup(exam, currentGroupIndex, syllabus, subjectIndex, progress): void
  {
    if (currentGroupIndex <= exam.groups.length-2)
    {
      const nextGroup = exam.groups[currentGroupIndex+1];
      this.currentQuestions.next(Questions.Questions.filter(q=> q.id.includes(nextGroup.group)).slice(0, 2));
      exam.answeredQuestion = 0;
      exam.currentGroup = nextGroup.group;
      this.questionMetaData.studentScore = 0;
    }
    else this.setSyllabus(subjectIndex, progress, syllabus);
  }
  //---------------------------------------------------
  setLowerGroup(exam, currentGroupIndex, syllabus, subjectIndex, progress): void
  {
    if (currentGroupIndex > 0)
    {
      const nextGroup = exam.groups[currentGroupIndex-1];
      this.currentQuestions.next(Questions.Questions.filter(q=> q.id.includes(nextGroup.group)).slice(0, 2));
      exam.answeredQuestion = 0;
      exam.currentGroup = nextGroup.group;
      this.questionMetaData.studentScore = 0;
    }
    else
    {
      this.setSyllabus(subjectIndex, progress, syllabus);
    }
  }
  //------------------------------------------------------------------
  getArabicExamQuestions(group: string): PlacementQuestion[]
  {
    const questions: PlacementQuestion[] = [];
    switch (group) {
      case 'g1.1':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_1ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_1GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_1SpeakingQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_1VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_1VocabularyQuestions));
        break;

      case 'g1.2':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_2ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_2GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_2SpeakingQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_2VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG1_2VocabularyQuestions));
        break;

      case 'g2.1':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_1ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_1GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_1SpeakingQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_1VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_1VocabularyQuestions));
        break;

      case 'g2.2':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_2ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_2TranslationQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_1GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_2VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_2VocabularyQuestions));
        break;

      case 'g2.3':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_3ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_3GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_3SpeakingQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_3VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG2_3VocabularyQuestions));
        break;

      case 'g3.1':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_1ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_1GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_1SpeakingQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_1VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_1VocabularyQuestions));
        break;

      case 'g3.2':
          questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_2ListeningQuestions));
          questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_2GrammarQuestions));
          questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_2SpeakingQuestions));
          questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_2VocabularyQuestions));
          questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_2VocabularyQuestions));
          break;

      case 'g3.3':
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_3ListeningQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_3GrammarQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_3SpeakingQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_3VocabularyQuestions));
        questions.push(this.getRandomQuestion(Questions.ArabicGroups.arG3_3VocabularyQuestions));
        break;

      default:
        break;
    }
    console.log("getArabicExamQuestions", group, questions);
    return questions;
  }
  //------------------------------------------------------------------
  getReadingExamQuestions(group: string): PlacementQuestion[]
  {
    console.log('group', group);
    const questions: PlacementQuestion[] = [];
    switch (group) {
      case 'g1':
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG1Questions));
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG1Questions));
        break;

      case 'g2':
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG2Questions));
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG2Questions));
        break;

      case 'g3':
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG3Questions));
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG3Questions));
        break;

      case 'g4':
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG4Questions));
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG4Questions));
        break;

      case 'g5':
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG5Questions));
        questions.push(this.getRandomQuestion(Questions.ReadingGroups.rG5Questions));
        break;


      default:
        break;
    }
    console.log("getReadingExamQuestions", group, questions);
    return questions;
  }
  //------------------------------------------------------------------
  getGrammarExamQuestions(group: string): PlacementQuestion[]
  {
    console.log('group', group);
    const questions: PlacementQuestion[] = [];
    switch (group) {
      case 'g1':
        questions.push(this.getRandomQuestion(Questions.GrammarGroups.gG1Questions));
        questions.push(this.getRandomQuestion(Questions.GrammarGroups.gG1Questions));
        break;

      case 'g2':
        questions.push(this.getRandomQuestion(Questions.GrammarGroups.gG2Questions));
        questions.push(this.getRandomQuestion(Questions.GrammarGroups.gG2Questions));
        break;

      case 'g3':
        questions.push(this.getRandomQuestion(Questions.GrammarGroups.gG3Questions));
        questions.push(this.getRandomQuestion(Questions.GrammarGroups.gG3Questions));
        break;
      default:
        break;
    }
    console.log("getGrammarExamQuestions", group, questions);
    return questions;
  } 
  //-------------------------------------------------------------------
  getRandomQuestion(questions: PlacementQuestion[]): any
  {
    const newQuestions = questions.filter(q=> !this.randomPickedQuestions.includes(q.id));
    const randomQuestion = newQuestions[Math.floor((Math.random()*newQuestions.length))];
    this.randomPickedQuestions.push(randomQuestion.id);

    console.log('RANDOM', randomQuestion);

    return randomQuestion;
  }
  //-------------------------------------------------------------------
  flowAction(
    examId: string,
    action: 'flow' | 'syllabus' | 'readingSyllabus',
    actionValue: string, subjectIndex?: any, progress?: any): void
  {
    console.log("flowAction", action, actionValue);
    if (action==='syllabus') this.setSyllabus(subjectIndex, progress, actionValue);
    else if (action==='readingSyllabus') this.setReadingSyllabus(actionValue, subjectIndex, progress);
    else {
      const exam = this.questionMetaData.exam;
      let questions = [];
      if (examId==='ArabicGeneralExam') questions = this.getArabicExamQuestions(exam.flow[+actionValue].group);
      else if (exam.id === 'SecondGrammarExam') questions =  this.getGrammarExamQuestions(exam.flow[0].group);
      else questions = this.getReadingExamQuestions(exam.flow[+actionValue].group);
      this.currentQuestions.next(questions);
      this.questionMetaData.exam.currentGroup = exam.flow[+actionValue].group;
      this.questionMetaData.exam.flowIndex = +actionValue;
    }
  }
  //-----------------------------------------------------------------]
  setReadingSyllabus(syllabusNumber: string, subjectIndex?: any, progress?: any): void
  {
    const age = moment().diff(this.studentsInfo.value[this.currentStudentIndex.value].birthDate, 'years');
    let syllabus = 'Ar.R.';

    if (age<8) syllabus += `A${syllabusNumber}`;
    else if (age<13) syllabus += `B${syllabusNumber}`;
    else syllabus += `C${syllabusNumber}`;

    this.setSyllabus(subjectIndex, progress, syllabus);
  }

  async updateClient(client: Client, clientData?: FormControl)
  {
    if (!clientData)
    {
      await this._datasource.updateDocument('clients', client.id,
                                            {
                                              lastUpdatedBy: await this._datasource.getCurrentUserName(),
                                              lastUpdatedDate: Date.now(),
                                              tags: ['Evaluated'],
                                              searchTerms:
                                              [
                                                client.firstName.toLowerCase(), client.lastName.toLowerCase(),
                                                client.firstName.toLowerCase()+' '+client.lastName.toLowerCase(),
                                                client.phone1.toString(),
                                                ...client.email.toLowerCase().split(','),
                                                client.referralCode,
                                                'evaluated'
                                              ]
                                            })
                            .then(async () => {
                              console.log("client updated");
                            })
                            .catch(() => {
                              console.log("failed");
                              this.alertMessage.next('Failed to update client data, try again !');
                              throw 'Error';
                            });
    }

    else
    {
      await this._datasource.updateDocument('clients', client.id,
                                            {
                                              firstName: CustomUtils.capitalizeName(clientData.value.firstName),
                                              lastName: CustomUtils.capitalizeName(clientData.value.lastName),
                                              email: clientData.value.email.toLowerCase(),
                                              city: CustomUtils.capitalizeName(clientData.value.city),
                                              address: CustomUtils.capitalizeName(clientData.value.address),
                                              zipCode: clientData.value.zipCode,
                                              phone1: clientData.value.phone1,
                                              _phone1Country: clientData.value._phone1Country,
                                              _country: clientData.value.country,
                                              lastUpdatedBy: await this._datasource.getCurrentUserName(),
                                              lastUpdatedDate: Date.now(),
                                              searchTerms :
                                              [
                                                clientData.value.firstName.toLowerCase(), clientData.value.lastName.toLowerCase(),
                                                clientData.value.firstName.toLowerCase()+' '+clientData.value.lastName.toLowerCase(),
                                                clientData.value.phone1.toString(),
                                                ...clientData.value.email.toLowerCase().split(','),
                                                client.referralCode,
                                              ]
                                            })
                            .then(async () => {
                              console.log("client updated");
                            })
                            .catch(() => {
                              console.log("faild");
                              this.alertMessage.next('Failed to update client data, try again !');
                              throw 'Error';
                            });
    }
  }
  //--------------------------------------------------
  submitQuranAnswer(subjectIndex: number, progress: PlacementProgress[]){


    this.questionMetaData.studentScore += +this.studentAnswer.value.actionValue;
    this.questionMetaData.exam.answeredQuestion += 1;

    if (this.currentQuestions.value.length)
      this.currentQuestions.next(this.currentQuestions.value.shift() && this.currentQuestions.value);


    //Finish Questions
    if (!this.currentQuestions.value.length)//->
    {
      const degree = this.questionMetaData.exam.degree || this.questionMetaData.exam.answeredQuestion;
      const scorePercent = Math.round(this.questionMetaData.studentScore/degree*100);
      let action = this.questionMetaData.exam.actions.find(a=> (scorePercent >= a.percentFrom && scorePercent <= a.percentTo));

      if (!action)
      {
        action = {
          action: this.studentAnswer.value.action as any,
          actionValue: this.studentAnswer.value.actionValue
        };
      }
      console.log('questionMetaData', this.questionMetaData)
      console.log('scorePercent', scorePercent);
      console.log('action', action);

      if (action?.action === 'Set Syllabus') this.setSyllabus(subjectIndex, progress, action.actionValue);
      else if (action?.action === 'Exam' || this.studentAnswer.value?.action === 'Exam') 
      {
        this.questionMetaData.type = 'Exam';
        const exam  = Questions.exams[action.actionValue];
        this.questionMetaData.exam = {...exam, answeredQuestion: 0};
        this.questionMetaData.studentScore = 0;
        const questions = Questions.Questions.filter(q=> q.id.includes(exam.groups[0].group));
        console.log(questions.length);
        this.currentQuestions.next(questions);  
      }
      else if (action.action === 'Set Syllabus By Age')
      {
        this.setSyllabusByAge(subjectIndex, progress, action.actionValue);
      }
      else if (action?.action === 'Next Question')
      {
          this.setNextQuestion(action.actionValue);
      }
  
    }
  }
  //--------------------------------------------------
  setStartPointByAge(startPoint: StartPoint): void
  {
    const age = moment().diff(this.studentsInfo.value[this.currentStudentIndex.value].birthDate, 'years');
    const action = startPoint.actionsByAge.find(a=> a.minAge <= age && a.maxAge >= age);
    if (action.action === 'Set Syllabus')
    {
      const subjectIndex = this.placementProgress.value.findIndex(subject=> !subject.syllabus);
      const progress = this.placementProgress.value;
      this.setSyllabus(subjectIndex, progress, action.actionValue)
    }
    else if (action.action === 'Question')
    {
      const firstQuestion = Questions.Questions.find(question => action.actionValue === question.id);
      this.currentQuestions.next([firstQuestion]);
    }
    else if (action.action === 'Exam')
    {
      this.questionMetaData.type = 'Exam';
      const exam  = Questions.exams[action.actionValue];
      console.log(action.actionValue, exam)
      this.questionMetaData.exam = {...exam, answeredQuestion: 0};
      this.questionMetaData.studentScore = 0;
      let questions = Questions.Questions.filter(q=> q.id.includes(exam.groups[0].group));
      console.log(questions.length);
      this.currentQuestions.next(questions);
    }
  }
}
