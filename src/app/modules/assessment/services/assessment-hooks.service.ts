import { Injectable } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import { AnswerAndQuestionData, AssessmentDoc, AssessmentHook, AssessmentPage, StudentAssessmentData } from 'app/modules/admin/assessment/models/assessment-hook';
import { ScheduleLesson } from '@custom/models/schedule-lesson';
import { TeacherService } from '@custom/services/teachers.service';
import { arrayUnion, doc, setDoc } from 'firebase/firestore';
import { firstValueFrom } from 'rxjs';
import { PlacementAnswer, PlacementQuestion } from '../models/questions/placement-question';

@Injectable({
  providedIn: 'root'
})
export class AssessmentHooksService {
    hook: AssessmentHook;
    selectedLesson = this._teacherService.selectedLesson;
    assDoc: AssessmentDoc;
    isTabActive = true;
    inactiveHook: AssessmentHook;
    answers: Record<string, Record<string, {sy?: string, _q?: AnswerAndQuestionData[]}>> = {};



  constructor(
    private _teacherService: TeacherService,
    private _firestore: Firestore,
  ) {
    document.addEventListener('visibilitychange', (event) => {
        this.isTabActive = document.visibilityState == 'visible'
        if (this.isTabActive) this.reopenTab();
        else if(this.hook) this.closeTab();
    });
    console.log(this.isTabActive)
   }

   async reopenTab(): Promise<void>
   {
       if (this.inactiveHook) this.openPage(this.inactiveHook.p)
   }



   async closeTab()
   {
    const selectedLesson = await firstValueFrom(this.selectedLesson);
     if (this.hook){
       this.saveHook({...this.hook}, selectedLesson['id']);
       this.inactiveHook = {...this.hook};
       this.hook = null;
     }
   }

  async openPage(pageName?)
  {
    if( pageName == "Students Names") this.sendData();

    const selectedLesson = await firstValueFrom(this.selectedLesson);
    if (this.hook) this.saveHook({...this.hook}, selectedLesson.id)
    if (selectedLesson)
    {
        this.hook = await this.getHook(pageName);
    }
  }

  async sendData(formData?: any)
  {
    this.assDoc = await this.getAssDoc(formData);
  }

  saveHook(hook: AssessmentHook, assId: string): void
  {
      if (hook)
      {
        hook.ed = Date.now();
        setDoc(
          doc(this._firestore,'assessment_hooks', assId),
          {
            ...this.assDoc,
            h: arrayUnion(hook),
            lu: Date.now()
          },
          {merge: true}
        )
      }
  }

    /**
   * Save answers to the firebase.
   *
   * @param {Record<string, Record<string, {sy?: string, _q?: AnswerAndQuestionData[]}>>} answers - The answers to be saved.
   * @param {string} assId - The ID of the assessment document.
   * @return {void} This function does not return anything.
   */
  saveAnswers(answers: Record<string, Record<string, {sy?: string, _q?: AnswerAndQuestionData[]}>>, assId: string): void
  {
      if (Object.keys(answers).length > 0)
      {
        this.assDoc['an'] = answers;
        setDoc(
          doc(this._firestore,'assessment_hooks', assId),
          {
            ...this.assDoc,
          },
          {merge: true}
        )
      }
  }

  async getAssDoc(formData: any): Promise<AssessmentDoc>{
      const selectedLesson = await firstValueFrom(this.selectedLesson);
      if(formData){
        const st = {};
        const studentsIds = formData.studentsInfo.map((s: object) => s['id']);
        console.log("formData",formData)
        formData.studentsInfo?.forEach((student: any)=>{
            const { id, assessmentData } = student;
            const { goal, subjects, syllabus } = assessmentData;
            const syllabi = syllabus?.map((s: any) => s.syllabi) || [];

            st[id] = {
                g: goal,
                s: subjects.join(','),
                syllabi: syllabi.join(','),
            }
        })
        return {
            _c: selectedLesson?.extended['clientId'] || "",
            _s: studentsIds.join(",") || "",
            _t: selectedLesson?.extended['teacherId'] || "",
            st: st || {"":{g:"",s:"",syllabi:"",}},
            sd: selectedLesson?.startDate,
            ed: selectedLesson?.endDate,
        }
    } else {
        return {
            _c: selectedLesson?.extended['clientId'] || "",
            _s: "",
            _t: selectedLesson?.extended['teacherId'] || "",
            st: {},
            sd: selectedLesson?.startDate,
            ed: selectedLesson?.endDate,
            an: {},
        }
    }

  }

  async getStudentData(stData: StudentAssessmentData): Promise<StudentAssessmentData> {
    return {
        g: stData.g,
        s: stData.s,
        syllabi: stData.syllabi,
    }
  }

  async getHook(pageName: AssessmentPage): Promise<AssessmentHook>
  {
    this.inactiveHook = null;

    return {
        sd: Date.now(),
        ed: 0,
        p: pageName
    }
  }

    /**
   * Sets the answers for a placement question.
   *
   * @param {PlacementAnswer} answer - The answer to set.
   * @param {PlacementQuestion} question - The question to set the answer for.
   * @param {string} studentId - The ID of the student.
   * @param {object} sub - The subject and syllabus information's.
   * @return {Promise<void>} A Promise that resolves when the answers are set.
   */
  async setAnswers(answer: PlacementAnswer, question: PlacementQuestion, studentId: string, sub: object): Promise<void> {
    const subject = sub['subject'];
    const syllabus = sub['syllabus'];
    if (!this.answers[studentId]) this.answers[studentId] = {};
    if (!this.answers[studentId][subject]) this.answers[studentId][subject] = {};
    if (!this.answers[studentId][subject]._q) this.answers[studentId][subject]._q = [];
    if (!this.answers[studentId][subject].sy && syllabus) this.answers[studentId][subject].sy = syllabus;

    // Check if the same answer and same question is not already in the array
    const found = this.answers[studentId][subject]._q.some(item => {
        return item.q.id === question.id && item.sa.id === answer.id;
    });

    if (!found) {
        const selectedLesson = await firstValueFrom(this.selectedLesson);
        const correctAnswer = question.answers.find((a: PlacementAnswer) => a.actionValue === "1"); // put the correct answer.
        this.answers[studentId][subject]._q.push({
            q: question,
            sa: answer,
            ca: correctAnswer || {},
            ts: +new Date(),
        });
        if (selectedLesson) this.saveAnswers(this.answers, selectedLesson.id);
    }
  }

}
