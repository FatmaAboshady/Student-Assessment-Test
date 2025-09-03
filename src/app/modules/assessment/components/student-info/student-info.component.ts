import { Component, ElementRef, OnDestroy, OnInit, Renderer2, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Student } from '@custom/models/student';
import { DatasourcesService } from '@custom/services/datasources.service';
import { CustomUtils } from '@custom/utils';
import moment from 'moment';
import { BehaviorSubject, debounceTime, delay, distinctUntilChanged, filter, firstValueFrom, Observable, pairwise, Subject, Subscription, take, takeUntil } from 'rxjs';
import { AssessmentService } from '../../services/assessment.service';
import * as Questions from '../../models/questions/index';
import { subject } from '../../models/subject';
import { PlacementProgress } from '../../models/questions/placement-progress';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Colors } from '../../models/colors';
import { Subjects } from '@custom/models/subject';
import { AppSettings } from '@custom/models/settings';
import { GmailService } from '@custom/apis/gmail.service';
import { isEqual } from 'lodash';
import { Header } from '@custom/email-templates/header';
import { Footer } from '@custom/email-templates/footer';
import { Footer2 } from '@custom/email-templates/footer2';
import { Client } from '@custom/models/client';
import { BASE_URL } from 'environments/environment';
import { ClickupService } from '@custom/apis/clickup.service';
import { FuseUtilsService } from '@fuse/services/utils';
import { ClickUpConstants } from '@custom/constants';
import { AppObserverService } from '@custom/services/app-observer.service';
import { AuthService } from '@custom/services/auth.service';
import { Role } from '@custom/models/role';
// import { TeacherService } from '@custom/services/teachers.service';
// import { LessonsListComponent } from 'app/modules/admin/dashboards/teachers/lessons/lessons.component';
import { ActivatedRoute, Params } from '@angular/router';
// import { ScheduleLesson } from '@custom/models/schedule-lesson';
import { Country } from '@custom/models/country';
import { SubjectTag, Tags } from '../../models/subject-tag';
import { PlacementQuestion } from '../../models/questions/placement-question';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AsyncPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ClientProfileComponent } from '../../addons/client-profile/client-profile.component';
import { SliderControllerComponent } from '../../addons/slider-controller/slider-controller.component';
import { AvatarsListComponent } from '../../addons/avatars-list/avatars-list.component';
import { ProfileCardComponent } from '../../addons/profile-card/profile-card.component';
import { ColorPalleteComponent } from '../../addons/color-pallete/color-pallete.component';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { GenderSelectorComponent } from '../../addons/gender-selector/gender-selector.component';
import { MemoCardComponent } from '../../addons/memo-card/memo-card.component';
import { ProfileAvatarComponent } from '../../addons/profile-avatar/profile-avatar.component';
import { MultipleChoiceComponent } from 'app/modules/admin/syllabus/templates/multiple-choice/multiple-choice.component';
import { TrueOrFalseComponent } from 'app/modules/admin/syllabus/templates/true-or-false/true-or-false.component';
import { AudioOptionsComponent } from 'app/modules/admin/syllabus/templates/audio-options/audio-options.component';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { GradeCircleComponent } from '../../addons/grade-circle/grade-circle.component';
import { LessonsTimetableComponent } from '../../addons/lessons-timetable/lessons-timetable.component';
import { LottiePlayerDirective } from '@custom/directives/lottie-player.directive';
import { MAT_DATE_FORMATS } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { AssessmentHooksService } from '../../services/assessment-hooks.service';
import { extraSpaceValidator, nonArabicValidator } from '@custom/validators/validators';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LayoutSyllabusDirective } from 'app/modules/admin/syllabus/directives/layout.directive';
import { MissingAlphabetComponent } from 'app/modules/admin/syllabus/templates/missing-alphabet/missing-alphabet.component';

@Component({
  selector: 'app-student-info',
  templateUrl: './student-info.component.html',
  styleUrls: ['./student-info.component.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [ReactiveFormsModule, MatStepperModule, MatFormFieldModule, MatInputModule, NgIf, NgFor, NgClass, MatSelectModule, MatButtonModule, MatIconModule, ClientProfileComponent, SliderControllerComponent, AvatarsListComponent, ProfileCardComponent, ColorPalleteComponent, MatDatepickerModule, GenderSelectorComponent, MemoCardComponent, ProfileAvatarComponent, MultipleChoiceComponent, TrueOrFalseComponent, AudioOptionsComponent, MissingAlphabetComponent, MatButtonToggleModule, GradeCircleComponent, LessonsTimetableComponent, LottiePlayerDirective, AsyncPipe, MatProgressSpinnerModule, LayoutSyllabusDirective],
  providers: [
    {
        provide: MAT_DATE_FORMATS,
        useValue: {
          parse: {
              dateInput: 'LL',
          },
          display: {
              dateInput: 'DD MMM YYYY',
              monthYearLabel: 'YYYY',
          },
      },
    },
  ]
})
export class StudentInfoComponent implements OnInit, OnDestroy {

  clientsSearchSubject = new Subject;
  clientsSearchSubscription: Subscription;

  studentInfoForm: FormGroup;
  clients = this._datasource.clients;
  evaluationClient= new BehaviorSubject<Client[]>(null);;

  clientStudents: BehaviorSubject<object[]> = this._assessment.clientStudents;

  newClientStudents = new BehaviorSubject<any>(null);

  subjects: Array<object> =
  [
    {name: 'Quran Recitation', 'avatar': 'assets/images/assessment/subjects/quran-recitation.svg', 'summary': "Beyond Words: Perfect Your Recitation of Allah's words"},
    {name: 'Quran Memorization', 'avatar': 'assets/images/assessment/subjects/quran-memorization.svg', 'summary': 'Guard the Words of Allah: Begin Your Hifz Journey'},
    {name: 'Quran Tafseer', 'avatar': 'assets/images/assessment/subjects/quran-tafseer.svg', 'summary': 'Unveil the Meaning: Interpretation and Insight from the Quran'},
    {name: 'Arabic Reading', 'avatar': 'assets/images/assessment/subjects/arabic-reading.svg', 'summary': 'Letters to Legacy: Unfolding the Arabic Script and the Language of Revelation'},
    {name: 'Arabic', 'avatar': 'assets/images/assessment/subjects/arabic-beautiful-language.svg', 'summary': 'Comprehensive Mastery: Listen, Read, Express, and Write in Arabic'},
    {name: 'Quran Arabic', 'avatar': 'assets/images/assessment/subjects/quran-arabic-language.svg', 'summary': 'From Script to Revelation: Navigating the Language of the Quran'},
    {name: 'Aqidah', 'avatar': 'assets/images/assessment/subjects/aqidah.svg', 'summary': "Rooted in Belief: Delving into Islam's Fundamental Tenets"},
    {name: 'Islamic Studies', 'avatar': 'assets/images/assessment/subjects/islamic-studies.svg', 'summary': 'Journey Through Faith: Navigating the Pillars and Perspectives of Islam'},
    {name: 'Fiqh', 'avatar': 'assets/images/assessment/subjects/fiqh.svg', 'summary': 'Living by Guidance: Delving into the Jurisprudence of Islam'},
    {name: 'Arabic Grammer', 'avatar': 'assets/images/assessment/subjects/arabic-grammer.svg', 'summary': 'Constructing Clarity: Mastering the Mechanics of the Arabic Language'},
    {name: 'Islamic History', 'avatar': 'assets/images/assessment/subjects/islamic-history.svg', 'summary': 'Echoes of the Past: Charting the Chronicles of Islamic Civilization'},
    {name: 'Islamic Ethics & Hadith', 'avatar': 'assets/images/assessment/subjects/islamic-ethics.svg', 'summary': 'Moral Compass & Prophetic Wisdom: Embracing Ethical Guidance from Hadith'},
    {name: 'Seerah', 'avatar': 'assets/images/assessment/subjects/seerah.svg', 'summary': "Prophet's Path: Tracing the Life and Legacy of Muhammad (peace be upon him)"},
    {name: 'Islam Basics', 'avatar' :'assets/images/assessment/subjects/quran-recitation.svg', 'summary': `Foundation First: Embrace the Core of Your Faith
    Every Muslim, young or old, has an intrinsic call to understand the pillars that uphold their faith. The 'Islam Basics' course provides this essential knowledge, laying down the fundamental tenets and teachings of Islam. Beyond rituals and recitations, our course is a deep dive into the values, beliefs, and practices pivotal to every Muslim. Whether you're beginning your spiritual journey or rekindling your connection, this program is your compass, guiding you towards the heart of what every Muslim should know.`}
  ];

  currentQuestions = this._assessment.currentQuestions;
  studentAnswer = this._assessment.studentAnswer;
  placementProgress = this._assessment.placementProgress;
  currentStudentIndex = this._assessment.currentStudentIndex;
  alertMessage = this._assessment.alertMessage;

  memorizationPlacementForm = this._formBuilder.group({
    oldJuz: 0,
    wantedJuz: [30, Validators.required],
    wantedSurah: '',
    isRevision: [false, Validators.required],
    revisionPages: [0.5, Validators.required],
  });

  colors = Colors;

  clientId = new FormControl('', { updateOn: 'change' });
  currentDay: string = moment().format('ddd');
  currentMonth = moment().format('MMMM');
  studentAge: Array<number> = [];

  sortedSyllabus2 = [];
  syllabus = [];
  categories = ['seed', 'sprout', 'sapling', 'tree', 'matureTree'];
  activeType = [];

  currentCats = [{
    type: '',
    // day: moment().format('ddd'),
    day: 'Today',
    src: ''
  },
  {
    type: '',
    // day: moment().format('ddd'),
    day: 'Today',
    src: ''
  }];

  futureCats = [
    [{
      type: '',
      duration: 0,
      src: '',
      month: ''
    }],
    [{
      type: '',
      duration: 0,
      src: '',
      month: ''
    }]
  ];

  expectedTimes = [];

  syllabusNames = [];

  totalLessonsHour: number = 0;

  planAmount = {
    'Elite': 0,
    'Pro': 0,
    'Essentials': 0,
    'Simple': 0
  };

  invoiceAmount: number;

  settings: AppSettings;

  clientForm: FormControl;

  client: Client;
  flag: number = 0;

  disabledQuestion: boolean = false;

  filteredSubjects: PlacementProgress[][] = [];

  lastStepVal: boolean = true;
  startDateTouched: boolean = false;

  //to show syllabus minimum hours
  showSyllabusHours = false;
  studentIndex;
  studentSyllabusIndex;
  maxDate = moment().subtract(5, 'years'); //date of 5 years before

  startDateControl = new FormControl();

  currentUserRoles;
  questionEndFlag: number = 0;
  // loggedInTeacher = this._teacherService.loggedInTeacher;

  // use it if you want to load lessons to auto select of the next evaluation of logged in teacher
  // lessons: ScheduleLesson[] = [];
  // requestTimeOutTimer: ReturnType<typeof setTimeout>;
  // isLessonsLoading: boolean;
  // lessonsInterval: ReturnType<typeof setInterval>;

  currentUserFromDB = this._auth.currentUserFromDB;

  sub: SubjectTag = Tags;
  isLoading = false;

  private _unsubscribeAll: Subject<any>;

  @ViewChild('clientsSearchInput') clientsSearchInput: ElementRef;
  @ViewChild('stepper') stepper: MatStepper;

  constructor(
    private _formBuilder: FormBuilder,
    private _datasource: DatasourcesService,
    private _assessment: AssessmentService,
    private _gmail: GmailService,
    private _clickupService: ClickupService,
    private _fuseUtilsService: FuseUtilsService,
    private _appObserver: AppObserverService,
    private _auth: AuthService,
    // private _teacherService: TeacherService,
    private _activatedRoute: ActivatedRoute,
    private _assessmentHooks: AssessmentHooksService

    ){
      this._unsubscribeAll = new Subject();
    }

  async ngOnInit(): Promise<void>
  {
    this.initializeForm();

    this.clientStudents.pipe(takeUntil(this._unsubscribeAll)).subscribe(students =>
    {
        if (students?.length) 
        {
            // make sure retrieved student display first then new student.
            this.initializeForm();
            this.studentsInfo.removeAt(0);

            //display Prospective students
            students?.map((student, index) => {
                this.retrieveStudent(student, index);
            })
        }            
    });

    this.placementProgress.pipe(takeUntil(this._unsubscribeAll), delay(100))
                            .subscribe((subjects)=>{
                              console.log('-=-=-=-=-=');
                              if (subjects.length && subjects.every(subject => subject.syllabus))
                              {
                                this.stepper.next();
                                this.questionEndFlag++;
                                this.displayPlacementProgress(this._assessment.currentStudentIndex.value);

                                if (this.questionEndFlag > 1) {
                                  this.stepper.previous();
                                  this.questionEndFlag--;
                                }
                                return;
                              }
                              else if (subjects.length)
                              {
                                const nextSubject = subjects.find(s=>s.syllabus==='');
                                if (nextSubject.subject in Questions.SequentialSubjects)
                                {
                                  const syllabus = Questions.SequentialSubjects[nextSubject.subject];
                                  const subjectIndex = subjects.findIndex(s=>s.syllabus==='');
                                  this._assessment.setSyllabus(subjectIndex, subjects, syllabus);
                                  // this.displayPlacementProgress(this._assessment.currentStudentIndex.value);
                                  this.currentQuestions.next([]);
                                }
                                else 
                                {
                                  //skip memorization exam when there is recitation syllabus
                                  if (
                                    nextSubject.subject === 'Quran Memorization' 
                                    && subjects.some(subject => subject.subject === 'Quran Recitation')
                                  )
                                  {
                                    this._assessment.setNextQuestion('qm-1');
                                  }
                                  else this.setFirstQuestion(nextSubject.subject);
                                }
                                
                              }
                            });

                            // setInterval(()=> console.log('this.sortedSyllabus2', this.sortedSyllabus2), 1000);

    this.memorizationPlacementForm.valueChanges.pipe(takeUntil(this._unsubscribeAll))
                            .subscribe((data)=>{
                              console.log(data);
                                this._assessment.memorizationSyllabus = `Q.M.${data.revisionPages >= 1? 'D' : 'B'}${data.wantedJuz}`;
                              });

    this._assessment.currentQuestions.pipe(takeUntil(this._unsubscribeAll))
                              .subscribe((questions)=>{
                                  const previousAnswer = this._assessment.studentAnswers.value?.find(a=> a?.id === questions[0]?.id);
                                //   console.log('previous answer', previousAnswer);
                                  if (previousAnswer){
                                    this._assessment.studentAnswer.next(previousAnswer);
                                    this._assessment.submitAnswer();
                                  }
                              });

    // set amount of each plan from database
    this._datasource.settings.pipe(takeUntil(this._unsubscribeAll))
                              .subscribe(settings => this.settings = settings);

    this.planAmount.Elite = this.settings.eliteRate;
    this.planAmount.Pro = this.settings.proRate;
    this.planAmount.Essentials = this.settings.essentialsRate;
    this.planAmount.Simple = this.settings.simpleRate;

    this._auth.currentUserRoles.pipe(take(1)).subscribe(async (roles) => {
      if (roles)
      {
        this.currentUserRoles = roles;

        if (this.currentUserRoles.includes('Teacher'))
        {
          this.handleClientEvaluation();

          // use it if you want to load lessons to auto select of the next evaluation of logged in teacher
          // // Subscribe to loggedIn teacher datasource
          // if ( !this._teacherService.loggedInTeacher.value)
          // this._teacherService.subscribeToLoggedInTeacherDatasource(this.currentUserFromDB?.value.email);

          // // Subscribe to id param
          // this._activatedRoute.queryParams.subscribe(async (params) => {

          //   if(params['id'])
          //   {
          //     this.clients = await firstValueFrom(this._datasource.getDocument('clients', params['id']));
          //     this.getClientStudents(this.clients);
          //   }
          //   else
          //   {
          //     // Subscribe to LoggedIn teacher data
          //     this._teacherService.loggedInTeacher.pipe(takeUntil(this._unsubscribeAll))
          //                                         .subscribe(async (teacher) => {
          //                                           if (teacher && this.currentUserFromDB.value)
          //                                           {

          //                                             if (!this._teacherService.lessonStartDate.value)
          //                                             {
          //                                                 const startDate = CustomUtils.startOfDay('date', Country[teacher._country].timezone, this.yesterdayDate);
          //                                                 this._teacherService.lessonStartDate.next(startDate);
          //                                             }

          //                                             if (!this._teacherService.lessonEndDate.value)
          //                                             {
          //                                                 const endDate = CustomUtils.endOfDay('date', Country[teacher._country].timezone, this.tomorrowDate);
          //                                                 this._teacherService.lessonEndDate.next(endDate);
          //                                             }

          //                                             await this.loadLessons();
          //                                           }

          //                                           // Subscribe to teacher lessons
          //                                           this._teacherService.teacherLessons.subscribe(async (lessons) => {
          //                                             if (lessons)
          //                                             {
          //                                               let evaluationLessons = [];
          //                                               this._teacherService.teacherLessons.value.forEach(async (lesson) =>
          //                                               {
          //                                                 if (lesson.extended['plan'] === 'Evaluation')
          //                                                 {
          //                                                   evaluationLessons.push(lesson);
          //                                                 }
          //                                               });

          //                                               // Filter lessons based on their end date being greater than or equal to the current date
          //                                               evaluationLessons = evaluationLessons.filter(lesson => new Date(parseInt(lesson.endDate, 10)) >= new Date());
          //                                               if (evaluationLessons[0]?.extended.clientId)
          //                                               {
          //                                                 this.clients = await firstValueFrom(this._datasource.getDocument('clients', evaluationLessons[0]?.extended.clientId));
          //                                                 this.getClientStudents(this.clients);
          //                                               }
          //                                             }
          //                                           });

          //                                         });
          //   }

          // });
        }
        else
        {
          this.clients = this._datasource.clients;
        }
      }
    });

    console.log(this.currentUserRoles);
  }

  // use this fun if you want to load lessons to auto select of the next evaluation of logged in teacher
  // async loadLessons(): Promise<void>
  // {
  //   this.isLessonsLoading = true;
  //   this.lessons = [];
  //   this._teacherService.teacherLessons.next(this.lessons);

  //   console.log('loadLesson');

  //   // Unlock and stop spinner if request timeout
  //   clearTimeout(this.requestTimeOutTimer);
  //   this.requestTimeOutTimer = setTimeout(() => {
  //       if (this.isLessonsLoading) {
  //           this.isLessonsLoading = false;
  //           this._appObserver.onFailure('Failed to load lessons, try again !');
  //       }
  //   }, 120000);

  //   this.lessons = await this._teacherService.loadLessons();
  //   console.log(this.lessons);

  //   if (!this.lessons) {
  //       this._appObserver.onFailure('Failed to load lessons, try again !');
  //       this.isLessonsLoading = false;
  //       return;
  //   }

  //   else if (!this.lessons.length) {
  //       this.isLessonsLoading = false;
  //       return;
  //   }

  //   clearInterval(this.lessonsInterval);

  //   this.lessonsInterval = setInterval(() => {
  //       //filter lessons through 3 hours only
  //       this.lessons.some((lesson) => {

  //           if (lesson.startDate <= (Date.now() + 10800000) && lesson.endDate >= Date.now() && lesson['status'] != 'Canceled')
  //           {
  //               const eventDate = moment(lesson.startDate);

  //               // Get the difference in between the current date and event date in seconds
  //               lesson['startingIn'] = eventDate.diff(moment(), 'seconds');
  //               lesson['lessonTime'] = this._secondsToRemaining(lesson['startingIn']);

  //               // Check if there is dalay or not
  //               if (lesson['startingIn'] < 0 && lesson['lessonDuration'] > Math.abs(lesson['startingIn']) + 1)
  //               {
  //                   lesson['delayTime'] = this._secondsToRemaining(Math.abs(lesson['startingIn']));
  //               }
  //               else
  //               {
  //                   lesson['delayTime'] = null;
  //                   if (lesson['status'] === 'Live' && Math.abs(lesson['startingIn']) === lesson['lessonDuration'] - 1)
  //                       lesson['status'] = 'Completed';

  //               }
  //               return true;
  //           }
  //           else
  //           {
  //               lesson.startingIn = null;
  //               lesson.delayTime = null;
  //           }
  //       });
  //   }, 1000);

  //   console.log(this.lessons);

  //   this._teacherService.teacherLessons.next(this.lessons);
  //   this.isLessonsLoading = false;
  // }

  // use this fun if you want to load lessons to auto select of the next evaluation of logged in teacher
  //return original format of time
  // timeFormat(time): string
  // {
  //   return time.toLocaleString(undefined,{minimumIntegerDigits: 2});
  // }


  private get notificationEmails(): string {
    const emails = Array.from(new Set([...this.client?.email.split(',')]))
    return (this.client?.tags || []).includes('Multiple Notifications') ? emails.join(','): emails[0];
  }

  addDBLog(data: {}): void
  {
    try
    {
      this._datasource.addDocument('assessment_logs', {...data, logsDate: Date.now(), clientId: this.client.id, clientName: this.client.firstName+' '+this.client.lastName})
                      .then(() => console.log('db log added'));
    }
    catch {}
  }

  handleClientEvaluation(): void {
    this._activatedRoute.params.subscribe(async (params: Params) => {
      if(params['id'])
      {
        await firstValueFrom(this._datasource.getDocument('clients', params['id']))
        .then(async (client) => {
            if (client) 
            {
                this.evaluationClient = client;
                this.clientId.setValue(client?.firstName + client?.lastName + client?.email);
                this.getClientStudents(this.evaluationClient);
            }
            else 
            {
                this.alertMessage.next('Failed to load client data, try again !');
                throw 'error';
            } 

        })
        .catch(() => {
        //   this._appObserver.onFailure('Failed to load client data, try again !');
          this.alertMessage.next('Failed to load client data, try again !');
          throw 'Error';
        });
      }
    });
  }

  trackByFn(index: number, item: any): any
  {
    return item.id || index;
  }

  getStudentSyllabus(syllabusCode: string){
    const syllabus = Subjects.find(s=> s.code == syllabusCode)
    return syllabus;
  }

  searchForClients(event)
  {
      if (!this.clientsSearchSubscription)
          this.clientsSearchSubscription =
              this.clientsSearchSubject.pipe(
                  filter((searchTerm: string) => !!searchTerm),
                  debounceTime(500),
                  distinctUntilChanged()
              )
              .pipe(takeUntil(this._unsubscribeAll)).subscribe(searchTerm => {
                      this._datasource.subscribeToClientsDatasource(searchTerm);
                  });
      const s = event.target.value.trim().toLowerCase();
      this.clientsSearchSubject.next(s);
  }

  resetClientsSearch()
  {
      this.clientsSearchInput.nativeElement.value = '';
      this.clientsSearchInput.nativeElement.focus();
      this.clientId.reset();
  }

  // send client new data to database
  async updateClient(clientForm?: FormControl): Promise<void>
  {
      
    this.clientForm = clientForm;

    if (clientForm.invalid || this.isLoading) return;

    this.isLoading = true;

    if (clientForm && clientForm.valid)
    {
      await this._assessment.updateClient(this.client, clientForm)
                                .then(()=>{
                                    this.isLoading = false;
                                })
                                .catch(()=> {
                                    this.alertMessage.next('Failed to save client data, try again !');
                                    this.isLoading = false;
                                });
    }
    else if (!clientForm)
    {
      await this._assessment.updateClient(this.client)
                                .then(()=>{
                                    this.isLoading = false;
                                })
                                .catch(()=> {
                                    this.alertMessage.next('Failed to save data, try again !');
                                    this.isLoading = false;
                                });
      
    }
    this.isLoading = false;
  }

  get studentsInfo(): FormArray
  {
    return this.studentInfoForm.get('studentsInfo') as FormArray;
  }

  get syllabusInfo(): FormArray
  {
    return this.studentInfoForm.get('studentsInfo') as FormArray;
  }

  get assessmentData(): FormGroup
  {
    return this.studentInfoForm.get('studentsInfo').get('assessmentData') as FormGroup;
  }

  initializeForm(): void
  {
    const clientFirstName = this.client && this.client.firstName ? this.client.firstName : '';

    this.studentInfoForm = this._formBuilder.group({
      studentsInfo: this._formBuilder.array([
        this._formBuilder.group({
          firstName: ['', [Validators.required, extraSpaceValidator, nonArabicValidator]],
          lastName: [clientFirstName, [Validators.required, extraSpaceValidator, nonArabicValidator]],
          avatar: ['', Validators.required],
          birthDate: ['', Validators.required],
          gender: ['', Validators.required],
          id: [''],
          assessmentData: this._formBuilder.group({
            color: ['', Validators.required],
            goal:['', Validators.required],
            subjects: [[], Validators.required],
            favorites: this._formBuilder.group({
              cartoon:['', Validators.required],
              schoolGrade: ['', Validators.required],
              schoolSubject: ['', Validators.required],
              game:['', Validators.required],
            }),
            arabic:[''],
            plan: [''],
            syllabus: this._formBuilder.array([
            ]),
            availableDays: {},
            startDate: [null],
          })
        })
      ]),
    });
  }

  // withoutName param used when user delete all retrieved Students and new students
  addStudent(withoutName?: boolean): void
  {
    const infoForm = this._formBuilder.group({
      firstName: ['', Validators.required],
      lastName: [this.client.firstName, Validators.required],
      avatar: ['', Validators.required],
      birthDate: ['', Validators.required],
      gender: ['', Validators.required],
      id: [''],
      assessmentData: this._formBuilder.group({
        color: ['', Validators.required],
        goal:['', Validators.required],
        subjects: [[], Validators.required],
        favorites: this._formBuilder.group({
          cartoon:['', Validators.required],
          schoolGrade: ['', Validators.required],
          schoolSubject: ['', Validators.required],
          game:['', Validators.required],
        }),
        arabic:[''],
        plan: [''],
        syllabus: this._formBuilder.array([
        ]),
        availableDays: {},
        startDate: [null],
      })
    });

    if (withoutName) this.studentsInfo.push(infoForm);
    else if (this.studentsInfo.at(-1).get('firstName').valid && this.studentsInfo.at(-1).get('lastName').valid) this.studentsInfo.push(infoForm);
  }

  addSyllabusInfo(index: number, syllabiIndex: number): void
  {
    if (!this.studentsInfo.at(index).get('assessmentData').get('syllabus'))
    {
      const assessmentDataGroup = this.studentsInfo.at(index).get('assessmentData') as FormGroup;
      assessmentDataGroup.addControl('syllabus', this._formBuilder.array([]));
    }

    const syllabiFormArray = (this.studentInfoForm.get('studentsInfo') as FormArray).at(index).get('assessmentData').get('syllabus') as FormArray;

    // Create a new syllabus form group
    const newSyllabi = this._formBuilder.group({
      subject: [''],
      syllabi: [''],
      lessonsHoursPerWeek: [''],
      sessionsPerWeek: [''],
      sessionsDuration: [''],
    });

    if(!syllabiFormArray.at(syllabiIndex))
    {
      syllabiFormArray.push(newSyllabi);
    }

    this.addSyllabi(index, syllabiIndex);
  }

  addSyllabi(studentI: number, syllabiI: number): void
  {
    this.syllabusNames[studentI].forEach((syllabi, index) => {
      if (syllabiI == index)
      {
        this.addStudentData('syllabi', syllabi, studentI, syllabiI);
        this.addStudentData('subject', this.filteredSubjects[studentI][syllabiI].subject, studentI, syllabiI);
      }
    });
  }

  // handle new student first name if user change it before click next.
  handleStudent(studentI: number): void
  {
    const firstName = this.studentsInfo.at(studentI).get('firstName').value.trim();
    const lastName = this.studentsInfo.at(studentI).get('lastName').value.trim();

    this.studentsInfo.at(studentI).get('firstName').setValue(firstName);
    this.studentsInfo.at(studentI).get('lastName').setValue(lastName);

    if (!firstName && !lastName && studentI > 0) this.studentsInfo.removeAt(studentI);
  }

  // delete Prospective students.
  deleteStudent(studentI: number): void
  {
    this.clientStudents.value.splice(studentI, 1);
    this.studentsInfo.removeAt(studentI);

    // check if you want to delete last student to show First Student Name box.
    if (this.clientStudents.value.length == 0 && this.studentsInfo.value.length == 0) this.addStudent(true);
  }

  currentSelectedSyllabus;
  //add Student Data in the form
  addStudentData(studentData: string, value: string | object | number, studentI: number, syllabiI?: number): void
  {
    // activity will be done later
    // if (['color', 'activity', 'subjects', 'arabic', 'goal'].includes(studentData)) this.studentsInfo.at(i).get('assessmentData').get(studentData).setValue(value);
    if (['color','subjects', 'arabic', 'goal', 'plan', 'availableDays', 'startDate'].includes(studentData)) this.studentsInfo.at(studentI).get('assessmentData').get(studentData).setValue(value);

    else if (['cartoon', 'game', 'schoolGrade', 'schoolSubject'].includes(studentData)) this.studentsInfo.at(studentI).get('assessmentData').get('favorites').get(studentData).setValue(value);

    else if (['lessonsHoursPerWeek', 'sessionsPerWeek', 'sessionsDuration', 'syllabi', 'subject'].includes(studentData))
    {
      const syllabiFormArray = (this.studentInfoForm.get('studentsInfo') as FormArray).at(studentI).get('assessmentData').get('syllabus') as FormArray;

      const syllabusFormGroup = syllabiFormArray.at(syllabiI) as FormGroup;
      this.currentSelectedSyllabus = Subjects.find(s=> s.code === syllabusFormGroup.value?.syllabi);

      syllabusFormGroup.get(studentData).setValue(value);
    }

    else this.studentsInfo.at(studentI).get(studentData).setValue(value);

    this.newClientStudents.next(this.studentsInfo.value);
  }

  async createNewStudents(): Promise<void>
  {
    this.isLoading = true;

    for (const [studentI, student] of this.studentsInfo.value.entries()) {
      if (!student.id) {
        this.studentsInfo.at(studentI).get('firstName').patchValue(CustomUtils.capitalizeName(this.studentsInfo.at(studentI).get('firstName').value));
        this.studentsInfo.at(studentI).get('lastName').patchValue(CustomUtils.capitalizeName(this.studentsInfo.at(studentI).get('lastName').value));
        const id = await this._assessment.createNewStudents(this.client, this.studentsInfo.value[studentI]);
        const newId = id.toString();
        this.studentsInfo.at(studentI).patchValue({ 'id': newId });
      }
    }
    this.isLoading = false;
    this.stepper.next();
  }

  async updateStudent(studentI: number, step: number, id?: string, processType?: string): Promise<void>
  {
    this.isLoading = true;
    await this._assessment.updateNewStudentData(this.studentsInfo.value[studentI], step, id).then(()=>{

        this.currentStudentIndex.next(studentI);
        
        if(processType !== 'sessions') this.stepper.next();
        this.isLoading = false;

    }).catch(()=>{
        this.isLoading = false;
    });

  }

  // get Prospective students from database & display them
  async getClientStudents(client?): Promise<void>
  {
    this.isLoading = true;
    this.flag += 1;
    this.client = client;

    this.addDBLog({info: 'load client and start assessment'});

    this.initializeForm();

    const _students = this.client._students?.map(_s => _s.split('__')[0]);

    await this._assessment.getClientStudents(_students);
    this.isLoading = false;
  }

  async setStudentsInfoForm()
  {
    this._assessment.setStudentsInfoForm(this.studentsInfo);
  }

  // retrieve student from database
  retrieveStudent(item: Student, index: number): void
  {
    const retrievedStartDate = item.assessmentData && item.assessmentData.startDate != null ? new Date(item.assessmentData.startDate) : null;

    const filteredSubjects = Tags.map(t => t.subject).filter(s => item.assessmentData?.subjects?.includes(s));        //filter subject to remove old assessment data in DB
    const filteredGoals    = Tags.map(t => t.label).filter(g => item.assessmentData?.goal?.split(',')?.includes(g));  //filter goals to remove old assessment data in DB
    
    console.log('retrieve Data');
    const infoForm = this._formBuilder.group
    ({
      firstName: [item.firstName , Validators.required],
      lastName: [item.lastName || this.client.firstName , Validators.required],
      avatar: [item.avatar],
      birthDate: [new Date(item.birthDate || undefined)],

      gender: [item.gender],
      assessmentData: this._formBuilder.group({
        color: [item.assessmentData?.color || '', Validators.required],
        goal: [filteredGoals?.join(',')?.trim() || '', Validators.required],

        // activity will be done later
        // activity: [item.assessmentData?.activity],
        subjects: [filteredSubjects || [], Validators.required],
        favorites: this._formBuilder.group({
          cartoon: [item.assessmentData?.favorites?.cartoon|| '', Validators.required],
          schoolGrade: [item.assessmentData?.favorites?.schoolGrade || '', Validators.required],
          schoolSubject: [item.assessmentData?.favorites?.schoolSubject || '', Validators.required],
          game: [item.assessmentData?.favorites?.game || '', Validators.required],
        }),
        arabic: [item.assessmentData?.arabic || ''],
        plan: [item.assessmentData?.plan || ''],
        syllabus: this._formBuilder.array([
        ]),
        availableDays: [item.assessmentData?.availableDays || {}],
        startDate: [retrievedStartDate],
      }),
      id: [item.id],
    });

    // comment this code if you don't want to keep previous questions' results

    const syllabusArray = infoForm.get('assessmentData').get('syllabus') as FormArray;

    if (item.assessmentData && item.assessmentData.syllabus)
    {
      item.assessmentData.syllabus.forEach((element) => {
        const syllabus = this._formBuilder.group({
          subject: [element.subject || ''],
          syllabi: [element.syllabi || ''],
          lessonsHoursPerWeek: [element.lessonsHoursPerWeek || ''],
          sessionsPerWeek: [element.sessionsPerWeek || ''],
          sessionsDuration: [element.sessionsDuration || ''],
        });
        syllabusArray.push(syllabus);
      });
    }

    this.studentsInfo.push(infoForm);
  }

  handleAge(): void
  {
    this.studentsInfo.getRawValue().forEach((student, studentI) =>
      {
        this.studentAge[studentI] = moment().diff(this.studentsInfo.at(studentI).get('birthDate').value, 'years');
      })
  }

  async handleSubjects(subject: string, index: number, studentI: number): Promise<void>
  {
    if (this.studentsInfo.value[studentI].assessmentData.subjects.includes(subject['name']))
    {
      this.studentsInfo.value[studentI].assessmentData.subjects = this.studentsInfo.value[studentI].assessmentData.subjects.filter(chosenSubject=>
        {
          return chosenSubject != subject['name'];
        })
    }
     else
    {
      if (this.studentsInfo.value[studentI].assessmentData.subjects == undefined) this.studentsInfo.value[studentI].assessmentData.subjects.push(subject['name']);
      else this.studentsInfo.value[studentI].assessmentData.subjects.push(subject['name']);
    }
    this.addStudentData('subjects', this.studentsInfo.value[studentI].assessmentData.subjects, studentI);
    console.log('update student');
    this.currentStudentIndex.next(studentI);
  }
  //------------------------------------------------------------
  onStepChange(ev: any): void
  {
    if (ev.selectedStep.label === 'questions')
    {

      const subjects: subject[] = this.studentsInfo.getRawValue()?.[this.currentStudentIndex.value].assessmentData.subjects;

      //SORT SUBJECTS BY PRIORITY (Quran Memorization then Quran Recitation then Tajweed then Arabic Language)
      const priorityOrder: subject[] = [
        'Quran Recitation',
        'Tajweed',
        'Quran Memorization',
        'Arabic Language'
      ];
    
      const sortedSubjects = subjects.sort((a, b) => {
          const indexA = priorityOrder.indexOf(a);
          const indexB = priorityOrder.indexOf(b);
      
          // If the subject is in the priority list, use its index for comparison, else move it to the end
          const rankA = indexA === -1 ? priorityOrder.length : indexA;
          const rankB = indexB === -1 ? priorityOrder.length : indexB;
      
          return rankA - rankB;
      });

      this._assessment.placementProgress.next(

        sortedSubjects.map(subject=> ({

          subject: subject,
          syllabus:  ''

        } as PlacementProgress))

      );

      this._assessment.studentAnswers.next([]);

      if (!(sortedSubjects[0] in Questions.SequentialSubjects)){
         this.setFirstQuestion(sortedSubjects[0]);
      }
        //   console.log('question');
        //   console.log(this.currentQuestions.value);

      this.questionEndFlag = 0;
    }

    if (ev.selectedStep.label === 'Summary Of Results')
    {
        this._assessmentHooks.sendData(this.studentInfoForm.getRawValue());
    }

    this._assessmentHooks.openPage(ev.selectedStep.label);
  }
  //------------------------------------------------------------
  setFirstQuestion(subject: string): void
  {
    const startPoint = Questions.StartPoints[subject];
    if (startPoint.type === 'Question')
    {
      const firstQuestion = Questions.Questions.find(question => startPoint.questionId === question.id);
      this.currentQuestions.next([firstQuestion]);
    }
    else if (startPoint.type === 'Action By Age')
    {
      this._assessment.setStartPointByAge(startPoint)
    }

  }
  //------------------------------------------------------------
  submitAnswer(): void
  {
    // console.log('this.memorizationPlacementForm.valid', this.memorizationPlacementForm.valid);
    const currentSubject = this._assessment.placementProgress.value?.find(s=> !s.syllabus);
    if (this.memorizationPlacementForm.valid) this.memorizationPlacementForm.markAsTouched();
    if (this._assessment.studentAnswer.value ||
        (currentSubject?.subject === 'Quran Memorization' && this.memorizationPlacementForm.valid)) this._assessment.submitAnswer();
  }
  //------------------------------------------------------------

  toggleDisabledQuestion(flag: string): void
  {
    if (flag == 'disabled') this.disabledQuestion = false;
    else this.disabledQuestion = true;
  }

  refreshStuntI(studentI: number): void
  {
    this.currentStudentIndex.next(studentI-1);
  }

  displayPlacementProgress(studentI: number): void
  {
    this.expectedTimes[studentI] = [];
    this.activeType[studentI] = [];

    // flag = 1 if the subjects of the placementProgress belongs to last student
    let flag = 0;

    this.placementProgress.value.forEach((subject, i) => {
      if (subject.syllabus && i === this.placementProgress.value.length-1)
      {
        flag = 1;
      }

      else
      {
        flag = 0;
      }
    });

    if (flag === 1)
    {
      // add last student syllabus - with cats & status - to previous student syllabus
      let s = [];
      this.removeDuplicatedSyllabus(this.placementProgress.value, studentI);

      this.filteredSubjects[studentI].forEach((subject, i) => {
        this.activeType[studentI][i] = this.activeType[studentI][i] || [];

        if (subject.syllabus && this.activeType[studentI].length === 0 || this.activeType[studentI][i]?.length === 0)
        {
          s.push(this.getSubject(subject.syllabus, studentI, i));

          this.syllabusNames[studentI] = this.syllabusNames[studentI] || [];

          if (i < this.studentsInfo.value[studentI].assessmentData.subjects.length)
          {
            this.syllabusNames[studentI][i] = subject.syllabus;
          };
        }
      });

      if (!this.sortedSyllabus2[studentI] || (this.sortedSyllabus2[studentI] && s.length > 0))
      {
        this.sortedSyllabus2[studentI] = s;
      }
      flag = 0;
    }

    if ((flag === 0 || (flag === 1 && this.placementProgress.value.length === 1)) && this.studentsInfo.at(studentI).get('assessmentData').get('syllabus'))
    {
      const assessmentDataGroup = this.studentsInfo.at(studentI).get('assessmentData') as FormGroup;
      assessmentDataGroup.removeControl('syllabus');
      this.updateStudent(studentI, 4, this.studentsInfo.at(studentI).get('id')?.value, 'sessions');
    }

    this.placementProgress.pipe(takeUntil(this._unsubscribeAll))
                              .subscribe((subjects)=> {
                                this.sortedSyllabus2.forEach((student, studentI) => {
                                  student.forEach((syllabi, syllabiI) => {
                                    this.expectedTimes[studentI][syllabiI] = this.futureTimes(studentI, syllabiI);
                                    this.addSyllabusInfo(studentI, syllabiI);
                                    this.handleLessonsHours(studentI, syllabiI);
                                    this.calcMonth(studentI, syllabiI);
                                  });
                                });
                              });
    console.log(this.expectedTimes);
  }

  // return array of objects contain student syllabus data
  // each object has (cat like sprout & sapling & ... - status of syllabi like current & finished & ...) of each student using studentI
  getSubject(subject: string, studentI: number, syllabiI: number): Array<object>
  {
    this.activeType[studentI] = this.activeType[studentI] || [];

    let subjectCode = Subjects.filter((sub, index)=>
                              {
                                if (sub.code == subject)
                                {
                                  this.activeType[studentI][syllabiI] = sub['type'];
                                };
                                if (subject.slice(0, subject.lastIndexOf('.')) === 'Ar.R')
                                  return sub.code.slice(0, sub.code.lastIndexOf('.')+2) == subject.slice(0, subject.lastIndexOf('.')+2);

                                else
                                  return sub.code.slice(0, sub.code.lastIndexOf('.')) == subject.slice(0, subject.lastIndexOf('.'));
                              });
                            //   console.log(this.activeType);

    subjectCode.sort((a, b) => {
      const stateOrder = {P: 0, A: 1, B: 2, C: 3, D: 4, E: 4};
      return stateOrder[a.code.slice(a.code.lastIndexOf('.')+1).slice(0, 1)] - stateOrder[b.code.slice(a.code.lastIndexOf('.')+1).slice(0, 1)];
    });

    if (subject.slice(0, subject.lastIndexOf('.')) === 'Q.M')
    {
      subjectCode.sort((a, b) => {
        let secondSort;
        if (a.code.slice(a.code.lastIndexOf('.')+1).slice(0, 1) === b.code.slice(a.code.lastIndexOf('.')+1).slice(0, 1)) {
          secondSort = parseInt(b.code.slice(a.code.lastIndexOf('.')+1).slice(1), 10) - parseInt(a.code.slice(a.code.lastIndexOf('.')+1).slice(1), 10);
        }
        return secondSort;
      });
    }

    this.syllabus = subjectCode;

    let filteredSyllabus =[];
    let seed = [];
    let sprout = [];
    let sapling = [];
    let tree = [];
    let matureTree = [];

    subjectCode.filter(syllabi =>
    {
      if (syllabi['type'] == 'seed') seed.push(syllabi);
      if (syllabi['type'] == 'sprout') sprout.push(syllabi);
      if (syllabi['type'] == 'sapling') sapling.push(syllabi);
      if (syllabi['type'] == 'tree') tree.push(syllabi);
      if (syllabi['type'] == 'mature tree') matureTree.push(syllabi);
    });

    filteredSyllabus.push({'seed' : seed}, {'sprout' : sprout}, {'sapling' : sapling}, {'tree' : tree}, {'matureTree' : matureTree});

    filteredSyllabus.forEach(cat => {
      cat[Object.keys(cat)[0]].forEach((syllabi, index) => {
        if (Object.keys(cat)[0] == this.activeType[studentI][syllabiI] && syllabi.code == subject)
        {
          let targetIndex = index;
          let arr = [];

          arr.push({'state': 'current','data': cat[Object.keys(cat)[0]][targetIndex]});
          cat[Object.keys(cat)[0]][targetIndex + 1] ? arr.push({'state': 'future','data' : cat[Object.keys(cat)[0]][targetIndex + 1]}) :
          cat[Object.keys(cat)[0]][targetIndex - 2] ? arr.push({'state': 'finished','data' : cat[Object.keys(cat)[0]][targetIndex - 2]}) :
          console.log();

          cat[Object.keys(cat)[0]][targetIndex - 1] ? arr.push({'state': 'finished','data' : cat[Object.keys(cat)[0]][targetIndex - 1]}) :
          cat[Object.keys(cat)[0]][targetIndex + 2] ? arr.push({'state': 'future','data' : cat[Object.keys(cat)[0]][targetIndex + 2]}) :
          console.log();

          cat[Object.keys(cat)[0]] = arr;
          arr.sort((a, b) => {
            const stateOrder = {finished: 0, current: 1, future: 2};
            return stateOrder[a.state] - stateOrder[b.state];
          });
        }
        else if (Object.keys(cat)[0] != this.activeType[studentI][syllabiI])
        {
          cat[Object.keys(cat)[0]] = cat[Object.keys(cat)[0]].slice(0, 3);
        }
      });
    });

    filteredSyllabus.forEach(cat => {
      if (Object.keys(cat)[0] != this.activeType[studentI][syllabiI] && this.categories.indexOf(Object.keys(cat)[0]) > this.categories.indexOf(this.activeType[studentI][syllabiI]))
      {
        cat[Object.keys(cat)[0]] = cat[Object.keys(cat)[0]].map((syllabi, index) => {
          return {'state': 'solid','data' : syllabi};
        })
      }
      else if(Object.keys(cat)[0] != this.activeType[studentI][syllabiI] && this.categories.indexOf(Object.keys(cat)[0]) < this.categories.indexOf(this.activeType[studentI][syllabiI]))
      {
        cat[Object.keys(cat)[0]] = cat[Object.keys(cat)[0]].map((syllabi, index) => {
          return {'state': 'finished','data' : syllabi};
        })
      }
    })

    return filteredSyllabus;
  }

  // return object contain current cat info & next cat with expected month to get into it
  futureTimes(studentI: number, syllabiI: number): object
  {
    const sortedSyllabus = this.sortedSyllabus2[studentI][syllabiI].filter((cat, index)=>
                                                                        {
                                                                          return cat[Object.keys(cat)[0]].length > 0;
                                                                        });

    const expectedTimes =
    {
      'current' :
        {
          type: '',
          src: '',
          month: ''
        },
      'future' :
      [
        {
          type: '',
          duration: 0,
          src: '',
          month: ''
        },
        {
          type: '',
          duration: 0,
          src: '',
          month: ''
        }
      ]
    };

    let syllabiIndex: number = -1;
    let catIndex: number = -1;

    expectedTimes.current.type = this.activeType[studentI][syllabiI]?.toUpperCase();

    if (this.activeType[studentI][syllabiI] == 'seed') expectedTimes.current.src = 'assets/images/assessment/seed2.svg';
    else if (this.activeType[studentI][syllabiI] == 'sprout') expectedTimes.current.src = 'assets/images/assessment/sprout2.svg';
    else if (this.activeType[studentI][syllabiI] == 'sapling') expectedTimes.current.src = 'assets/images/assessment/sapling2.svg';
    else if (this.activeType[studentI][syllabiI] == 'tree') expectedTimes.current.src = 'assets/images/assessment/tree2.svg';
    else if (this.activeType[studentI][syllabiI] == 'matureTree') expectedTimes.current.src = 'assets/images/assessment/mature-tree2.svg';

    sortedSyllabus.forEach((cat, catI) => {
      if (cat[Object.keys(cat)[0]])
      {
        cat[Object.keys(cat)[0]]?.forEach((syllabi,syI)=> {
          if (syllabi.state == 'current')
          {
            catIndex = catI;
            syllabiIndex = syI;
          }

          if (catIndex >= 0)
          {

            if (sortedSyllabus[catIndex+1] && syllabiIndex != undefined && Object.keys(cat)[0] == Object.keys(sortedSyllabus[catIndex+1])[0] )
            {
              expectedTimes.future[0].type = Object.keys(sortedSyllabus[catIndex+1])[0].toUpperCase();

              if (Object.keys(sortedSyllabus[catIndex+1])[0] == 'seed') expectedTimes.future[0].src = 'assets/images/assessment/seed2.svg';
              else if (Object.keys(sortedSyllabus[catIndex+1])[0] == 'sprout') expectedTimes.future[0].src = 'assets/images/assessment/sprout1.svg';
              else if (Object.keys(sortedSyllabus[catIndex+1])[0] == 'sapling') expectedTimes.future[0].src = 'assets/images/assessment/sapling1.svg';
              else if (Object.keys(sortedSyllabus[catIndex+1])[0] == 'tree') expectedTimes.future[0].src = 'assets/images/assessment/tree1.svg';
              else if (Object.keys(sortedSyllabus[catIndex+1])[0] == 'matureTree') expectedTimes.future[0].src = 'assets/images/assessment/mature-tree1.svg';

              expectedTimes.future[1].duration += syllabi.data.duration;
            }

            else if (sortedSyllabus[catIndex+2])
            {
              if (Object.keys(cat)[0] == Object.keys(sortedSyllabus[catIndex+2])[0])
              {
                if (Object.keys(sortedSyllabus[catIndex+2]).length > 0) expectedTimes.future[1].type = Object.keys(sortedSyllabus[catIndex+2])[0].toUpperCase();

                if (Object.keys(sortedSyllabus[catIndex+2])[0] == 'seed') expectedTimes.future[1].src = 'assets/images/assessment/seed2.svg';
                else if (Object.keys(sortedSyllabus[catIndex+2])[0] == 'sprout') expectedTimes.future[1].src = 'assets/images/assessment/sprout1.svg';
                else if (Object.keys(sortedSyllabus[catIndex+2])[0] == 'sapling') expectedTimes.future[1].src = 'assets/images/assessment/sapling1.svg';
                else if (Object.keys(sortedSyllabus[catIndex+2])[0] == 'tree') expectedTimes.future[1].src = 'assets/images/assessment/tree1.svg';
                else if (Object.keys(sortedSyllabus[catIndex+2])[0] == 'matureTree') expectedTimes.future[1].src = 'assets/images/assessment/mature-tree1.svg';
              }
            }

            if (syllabiIndex != undefined && syI >= syllabiIndex && Object.keys(cat)[0] == Object.keys(sortedSyllabus[catIndex])[0])
            {
              expectedTimes.future[0].duration += syllabi.data.duration;
            }

            // if subject has only one syllabi or the result of the test is the last syllabi of the subject
            if (!sortedSyllabus[catIndex+1])
            {
              expectedTimes.future[0].src = 'assets/images/assessment/checked.svg';
              expectedTimes.future[0].type = 'DONE'
            }
          }
        });
      }
    })
    console.log(expectedTimes);
    console.log(this.sortedSyllabus2);

    return expectedTimes;
  }

  // calc expected month to get into next 2 cat
  calcMonth(studentIndex: number, newIndex: number): void
  {
    const futureMonth = moment().add(Math.ceil(this.expectedTimes[studentIndex][newIndex]?.future[0].duration / this.studentsInfo.value[studentIndex].assessmentData?.syllabus[newIndex].lessonsHoursPerWeek / 4), 'M');

    this.expectedTimes[studentIndex][newIndex].future[0].month = CustomUtils.formatDate(futureMonth.toDate(), 8);
    this.expectedTimes[studentIndex][newIndex].future[1].month = CustomUtils.formatDate(moment(futureMonth).add(Math.ceil(this.expectedTimes[studentIndex][newIndex].future[1].duration / this.studentsInfo.value[studentIndex].assessmentData.syllabus[newIndex].lessonsHoursPerWeek / 4), 'M').toDate(), 8);
  }

  // remove duplicated syllabus with it's object from placementProgress
  removeDuplicatedSyllabus(subjects: PlacementProgress[], studentI: number): void
  {
    this.filteredSubjects[studentI] = this.filteredSubjects[studentI] || [];

    const filteredSubjects = [];

    subjects.forEach(subject => {
      if (!filteredSubjects.some(sub => sub.syllabus === subject.syllabus))
      {
        filteredSubjects.push(subject);
      }
    });

    this.filteredSubjects[studentI] = filteredSubjects;
  }

  handleLessonsHours(i:number, syllabiIndex: number, operation?: string): void
  {
    //set default value (1.5) for first time or saved value in database
    if (!operation)
    {
      if (this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek)
        this.addStudentData('lessonsHoursPerWeek', this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek, i, syllabiIndex);

      else this.addStudentData('lessonsHoursPerWeek', 1.5, i, syllabiIndex);
    }

    // change the value upon the condition
    if (operation === 'add')
    {
      if (this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek >= 0
          && this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek < 50)
        this.addStudentData('lessonsHoursPerWeek', this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek+.25, i, syllabiIndex);
      else if (!this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek)
        this.addStudentData('lessonsHoursPerWeek', 1.75, i, syllabiIndex);
    }
    else if (operation === 'remove' && this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek > 0)
    {
      if (this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek
          && this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek > 0)
        this.addStudentData('lessonsHoursPerWeek', this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek-.25, i, syllabiIndex);
      else if (!this.studentsInfo.value[i].assessmentData.syllabus[syllabiIndex].lessonsHoursPerWeek)
        this.addStudentData('lessonsHoursPerWeek', 1.25, i, syllabiIndex);
    }
  }

  //set default values to sessionsDuration as 60 min & sessionsPerWeek as lessonsHoursPerWeek
  defaultSessionsDuration(): void
  {
    this.studentsInfo.value.forEach((student, studentI) => {
      const availableDaysSelected = Object.values(student.assessmentData.availableDays).flat(1).length;

      student.assessmentData.syllabus.forEach((syllabi, syllabiI) => {
        if (syllabi.lessonsHoursPerWeek > 0 && availableDaysSelected > 0)
        {
          if (Number.isInteger(syllabi.lessonsHoursPerWeek))
          {
            this.addStudentData('sessionsPerWeek', syllabi.lessonsHoursPerWeek, studentI, syllabiI);
            this.addStudentData('sessionsDuration', 60, studentI, syllabiI);
          }
          else
          {
            const lessonHours   = Math.floor(syllabi.lessonsHoursPerWeek);
            const lessonMinutes = Math.round((syllabi.lessonsHoursPerWeek - lessonHours) * 60);
            const lessonsHoursPerWeek = this.calculateSessionsAndDuration(lessonHours, lessonMinutes);
            this.addStudentData('sessionsPerWeek', lessonsHoursPerWeek.sessions, studentI, syllabiI);
            this.addStudentData('sessionsDuration',  lessonsHoursPerWeek.duration, studentI, syllabiI);
          }
        }
        else
        {
            this.addStudentData('sessionsPerWeek', 0, studentI, syllabiI);
            this.addStudentData('sessionsDuration', 60, studentI, syllabiI);
        }
        this.updateStudent(studentI, 10, student.id, 'sessions');
        this.updateLessonsHours(studentI, syllabiI);
        this.handleLessonsPlan();
      })
    })
    this.stepper.next();
  }

  calculateSessionsAndDuration(totalHours: number, totalMinutes: number) {

    // Calculate the total duration in minutes
    let totalDurationInMinutes = totalHours * 60 + totalMinutes;

    // Check if the total duration is a multiple of 60
    if (Number.isInteger(totalDurationInMinutes / 60))
    {
      return { sessions: totalDurationInMinutes/60, duration: 60 };
    }

    // Check if the total duration is a multiple of 45
    if (Number.isInteger(totalDurationInMinutes / 45))
    {
      return { sessions:  totalDurationInMinutes / 45, duration: 45 };
    }

    // Check if the total duration is a multiple of 30
    if (Number.isInteger(totalDurationInMinutes / 30))
    {
      return { sessions:  totalDurationInMinutes / 30, duration: 30 };
    }

    // Check if the total duration is a multiple of 15
    if (totalDurationInMinutes % 15 !== 0)
    {
      return { sessions: 0, duration: 15 };
    }

    // Calculate the number of sessions
    const sessions = totalDurationInMinutes / 15;
    return { sessions: sessions, duration: 15 };
  }


  sessionsPerWeek(operation: string, studentI:number, syllabus: string, syllabiI?:number): void
  {

    const availableDaysSelected = Object.values(this.studentsInfo.value[studentI].assessmentData.availableDays).flat(1).length;

    //Check if any availble days selected 
    if(availableDaysSelected < 1) 
    {
    //   this._appObserver.onFailure(`Should Select available days first for ${this.studentsInfo.value[studentI].firstName}!`)
      this.alertMessage.next(`Should Select available days first for ${this.studentsInfo.value[studentI].firstName}!`)
      return;
    }

    if (this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek - 1 < 0 && operation === 'remove') return;  // return if session is fewer than 0

    if (operation === 'add' && this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek < 7)
    {
      if (this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek)
        this.addStudentData('sessionsPerWeek', this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek + 1, studentI, syllabiI);
      else
        this.addStudentData('sessionsPerWeek', 1, studentI, syllabiI);
    }
    else if (operation === 'remove' && this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek > 0)
    {
      if (this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek)
        this.addStudentData('sessionsPerWeek', this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek - 1, studentI, syllabiI);
    }

    this.updateLessonsHours(studentI, syllabiI); 
    this.updateStudent(studentI, 10, this.studentsInfo.value[studentI].id, 'sessions');
  }

  sessionsDuration(operation: string, studentI:number, syllabiI?:number): void
  {
    if (operation == 'add')
    {
      if (this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration)
        this.addStudentData('sessionsDuration', this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration + 15, studentI, syllabiI);
      else
        this.addStudentData('sessionsDuration', 45, studentI, syllabiI);
    }
    else if (operation == 'remove' && this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration > 15)
    {
      if (this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration)
        this.addStudentData('sessionsDuration', this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration - 15, studentI, syllabiI);
      }
  }

  // to make sure sessionsPerWeek + sessionsDuration = lessonsHoursPerWeek
  updateLessonsHours(studentI: number, syllabiI: number): void
  {
    if (this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek * this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration / 60 != this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].lessonsHoursPerWeek)
    {
      this.addStudentData('lessonsHoursPerWeek', this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsPerWeek * this.studentsInfo.value[studentI].assessmentData.syllabus[syllabiI].sessionsDuration / 60, studentI, syllabiI);
      this.handleLessonsPlan();
    }
  }

  handleLessonsPlan(plan?: string): void
  {
    this.totalLessonsHour = 0;
    this.studentsInfo.value.forEach((student, index) => {
      if (plan && student.assessmentData.plan !== plan)
      {
        console.log(plan);
        this.addStudentData('plan', plan, index);
        // this.updateStudent(index, 11, this.studentsInfo.at(index).get('id')?.value);
      }
      else if (plan && student.assessmentData.plan === plan)
      {
        this.addStudentData('plan', '', index);
        // this.updateStudent(index, 11, this.studentsInfo.at(index).get('id')?.value);
      }

      student.assessmentData.syllabus.forEach( syllabi =>{
        this.totalLessonsHour += (syllabi.sessionsPerWeek * (syllabi.sessionsDuration / 60)) * 4;
      })
    });
    this.calcInvoiceAmount();
  }

  resetLessonsPlan(): void
  {
      this.studentsInfo.value.forEach((student, index) => {
          this.studentsInfo.at(index).get('assessmentData').get('plan').setValue(null);
          if (student.assessmentData.plan !== '')
          {
              this.addStudentData('plan', '', index);
              this.updateStudent(index, 11, this.studentsInfo.at(index).get('id')?.value);
          }
      });
  }

  calcInvoiceAmount(): void
  {
    this.invoiceAmount = this.planAmount[this.studentsInfo.value[0]?.assessmentData?.plan] * this.totalLessonsHour;
  }

  handleAvailableDays(day: string, studentI: number): void
  {
    if (Object.keys(this.studentsInfo.value[studentI].assessmentData.availableDays).includes(day))
    {
      delete this.studentsInfo.value[studentI].assessmentData.availableDays[day];
    }
    else
    {
      this.studentsInfo.value[studentI].assessmentData.availableDays[day] = [];
    }
    this.addStudentData('availableDays', this.studentsInfo.value[studentI].assessmentData.availableDays, studentI);
  }

  setStartDate(e: any, studentI: number): void
  {
    //uncomment this code if you want to restrict startDate to be one of the available days
    // if (Object.keys(this.studentsInfo.value[studentI].assessmentData.availableDays).includes(e.value.format('ddd').toUpperCase()))
    // {
      this.addStudentData('startDate', e.value._d, studentI);
      // this.lastStepVal = false;
    // }

    // else
    // {
    //   this._appObserver.onFailure('Start date must be one of the available days');
    //   this.lastStepVal = true;
    //   this.startDateTouched = true;
    // }
  }

  async reportClientEmail(): Promise<void>
  {
    let body = '';
    let students = [];
    let activeSyllabi = [[]];
    let newSyllabi = [[]];
    let container = [[]];
    let logo =[];
    let welcome = [];
    let clientName = [];
    let expect = [];
    const categoriesObject = {seed: 'Seed', sapling: 'Sapling', sprout: 'Sprout', tree: 'Tree', matureTree:'Mature Tree' };
    this.isLoading = true;

    this.studentsInfo.value.forEach((student, studentI) => {
      students[studentI] = '';
      activeSyllabi[studentI] = activeSyllabi[studentI] || [''];
      student.assessmentData.syllabus.forEach((syllabi,syllabiI) => {
        this.sortedSyllabus2[studentI][syllabiI].forEach((cat, i) => {
          if(i == 0)
          {
            container[studentI] = container[studentI] || [''];
            container[studentI][syllabiI] = [''];
          }
          activeSyllabi[studentI] = activeSyllabi[studentI] || [''];
          newSyllabi[studentI] = [''];
          container[studentI] = container[studentI] || [''];

          if (cat[Object.keys(cat)[0]] != undefined && cat[Object.keys(cat)[0]].length > 0)
          {
            newSyllabi[studentI][syllabiI] = [''];

            if (Object.keys(cat)[0] == this.activeType[studentI][syllabiI])
            {
              activeSyllabi[studentI][syllabiI] =  [''];

              cat[Object.keys(cat)[0]].forEach(syllabi => {
                if (syllabi.state == 'current')
                {
                  activeSyllabi[studentI][syllabiI] +=
                  `
                  <td align="center" style="padding:0;Margin:0">
                    <div class="circle" style="border:10px solid #91C69D">
                        <span style="margin:auto">${syllabi.data.code?.slice(syllabi.data.code?.lastIndexOf('.')+1)}</span>
                    </div>
                    </td>
                  `
                }

                if (syllabi.state == 'finished')
                {
                  activeSyllabi[studentI][syllabiI] +=
                  `
                  <td align="center" style="padding:0;Margin:0">
                       <div class="circle" style="border:4px solid #91C69D;">
                            <span style="margin:auto">${syllabi.data.code?.slice(syllabi.data.code?.lastIndexOf('.')+1)}</span>
                        </div>
                   </td>
                  `
                }

                if (syllabi.state == 'future')
                {
                    activeSyllabi[studentI][syllabiI] +=
                    `
                      <td align="center" style="padding:0;Margin:0">
                            <div class="circle" style="border:4px solid #91C69D;">
                                <span style="margin:auto">${syllabi.data.code?.slice(syllabi.data.code?.lastIndexOf('.')+1)}</span>
                            </div>
                        </td>
                    `
                }
                else
                {
                  activeSyllabi[studentI][syllabiI] += ``
                }
              });
            }

            else
            {
              cat[Object.keys(cat)[0]].forEach((syllabi, i) => {

                if (syllabi.state == 'finished')
                {
                  newSyllabi[studentI][syllabiI] +=
                  `
                  <span class="finished">
                    ${syllabi.data.code?.slice(syllabi.data.code?.lastIndexOf('.')+1)}
                  </span>
                  `
                }

                if (syllabi.state == 'solid')
                {
                    newSyllabi[studentI][syllabiI] +=
                    `
                      <span class="solid">
                        ${syllabi.data.code?.slice(syllabi.data.code?.lastIndexOf('.')+1)}
                      </span>
                    `

                }

              });

                if (this.categories.indexOf(Object.keys(cat)[0]) == this.categories.indexOf(this.activeType[studentI][syllabiI]) + 1)
                {
                  container[studentI][syllabiI] +=
                  `
                  <td class="esdev-mso-td" valign="top" style="padding:0;Margin:0">
                  <table cellpadding="0" cellspacing="0" align="left" class="es-left" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;float:left">
                      <tr>
                      <td align="center" valign="top" style="padding:0;Margin:0;width:125px">
                      <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                          <tr>
                          <td align="center" style="padding:0;Margin:0;font-size:0"><img class="img-5896" src="${BASE_URL}/assets/images/assessment/${Object.keys(cat)[0]}1.png" alt="" width="62" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none"></td>
                          </tr>
                          <tr>
                          <td align="center" style="padding:0;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#2D3142;font-size:18px"><!-- Preparatory Category --></p><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#2D3142;font-size:18px"><strong>${categoriesObject[Object.keys(cat)[0]]}</strong></p></td>
                          </tr>
                      </table></td>
                      </tr>
                  </table></td>
                  `
                }

                else if(this.categories.indexOf(Object.keys(cat)[0]) < this.categories.indexOf(this.activeType[studentI][syllabiI]))
                {
                  container[studentI][syllabiI] +=
                  `
                  <td class="esdev-mso-td" valign="top" style="padding:0;Margin:0">
                  <table cellpadding="0" cellspacing="0" align="left" class="es-left" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;float:left">
                      <tr>
                      <td align="center" valign="top" style="padding:0;Margin:0;width:125px">
                      <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                          <tr>
                          <td align="center" style="padding:0;Margin:0;font-size:0"><img class="img-5896" src="${BASE_URL}/assets/images/assessment/${Object.keys(cat)[0]}3.png" alt="" width="62" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none"></td>
                          </tr>
                          <tr>
                          <td align="center" style="padding:0;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#2D3142;font-size:18px"><!-- Preparatory Category --></p><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#2D3142;font-size:18px"><strong>${categoriesObject[Object.keys(cat)[0]]}</strong></p></td>
                          </tr>
                      </table></td>
                      </tr>
                  </table></td>
                  `
                }

                else
                {
                  container[studentI][syllabiI] +=
                  `
                  <td class="esdev-mso-td" valign="top" style="padding:0;Margin:0">
                  <table cellpadding="0" cellspacing="0" align="left" class="es-left" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;float:left">
                      <tr>
                      <td align="center" valign="top" style="padding:0;Margin:0;width:125px">
                      <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                          <tr>
                          <td align="center" style="padding:0;Margin:0;font-size:0"><img class="img-5896" src="${BASE_URL}/assets/images/assessment/${Object.keys(cat)[0]}1.png" alt="" width="62" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none"></td>
                          </tr>
                          <tr>
                          <td align="center" style="padding:0;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#2D3142;font-size:18px"><!-- Preparatory Category --></p><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#2D3142;font-size:18px"><strong>${categoriesObject[Object.keys(cat)[0]]}</strong></p></td>
                          </tr>
                      </table></td>
                      </tr>
                  </table></td>
                  `
                }
            }
          }

          else
          {
            activeSyllabi[studentI][syllabiI] = ``;
            newSyllabi[studentI][syllabiI] = ``;
          }

        });

        students[studentI] +=
        `
        <!-- TODO Start Placement -->
        <table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important">
        <tr>
          <td align="center" style="padding:0;Margin:0">
          <table bgcolor="#efefef" class="es-content-body" align="center" cellpadding="0" cellspacing="0" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:white;width:600px;" role="none">
            <tr>
              <td align="left" style="padding:0;Margin:0;padding-top:20px;padding-right:40px;padding-left:40px">
              <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                <tr>
                  <td align="center" valign="top" style="padding:20px;Margin:0;width:520px">
                  <table cellpadding="0" cellspacing="0" width="100%" bgcolor="#fafafa" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:separate;border-spacing:0px;background-color:white;border-radius:10px" role="presentation">
                    <tr>
                      <td align="center" style="padding:5px;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:24px !important;letter-spacing:0;color:#2D3142;font-size:16px">${student.firstName}'s placement for ${student.assessmentData.subjects[syllabiI]}</p></td>
                    </tr>
                    <tr>
                      <td align="center" style="padding:20px;Margin:0"><a style="mso-line-height-rule:exactly;text-decoration:none;color:white;font-size:larger;background:#118D43;border-radius:10px;font-weight:700;width:92px;margin:auto 0px;padding:10px" >${syllabi.syllabi} </a></td>
                    </tr>
                  </table></td>
                </tr>
              </table></td>
            </tr>
          </table></td>
        </tr>
      </table>
        <!-- TODO End Placement -->


            <table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important">
                <tr>
                <td align="center" style="padding:0;Margin:0">
                <table bgcolor="#efefef" class="es-content-body" align="center" cellpadding="0" cellspacing="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:white;width:600px">
                    <tr>
                    <td align="left" style="padding:0;Margin:0">
                    <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                        <tr>
                        <td align="center" valign="top" style="padding:0;Margin:0;width:600px">
                        <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                            <tr>
                            <td align="center" style="padding:0;Margin:0;font-size:0"><img class="img-1439" src="${BASE_URL}/${this.expectedTimes[studentI][syllabiI].current.src.slice(0, this.expectedTimes[studentI][syllabiI].current.src.lastIndexOf('.')).concat('.png')}" alt="syllabi image" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none;border-radius:0" title="syllabi image" width="140"></td>
                            </tr>
                            <tr>
                            <td align="center" style="padding:0;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:21px;letter-spacing:0;color:#2D3142;font-size:14px"><!-- (Cat.) --></p><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:42px;letter-spacing:0;color:#2D3142;font-size:28px"><strong>${this.expectedTimes[studentI][syllabiI].current.type}</strong></p></td>
                            </tr>
                            </table></td>
                            </tr>
                        </table></td>
                        </tr>
                    </table></td>
                    </tr>
                </table>
                <table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important">
                    <tr>
                    <td align="center" style="padding:0;Margin:0">
                    <table bgcolor="#efefef" class="es-content-body" align="center" cellpadding="0" cellspacing="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:white;width:600px;">
                        <tr>
                        <td align="left" style="padding:0;Margin:0;padding-top:15px">
                        <table cellpadding="0" cellspacing="0" align="right" class="es-right" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;float:right">
                            <tr>
                            <td align="center" valign="top" style="padding:0;Margin:0;width:600px">
                            <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                                <tr>
                                ${activeSyllabi[studentI][syllabiI]}
                                </tr>
                            </table></td>
                            </tr>
                        </table></td>
                        </tr>
                    </table></td>
                    </tr>
                </table>
                <table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important">
                <tr>
                <td align="center" style="padding:0;Margin:0">
                <table bgcolor="#efefef" class="es-content-body" align="center" cellpadding="0" cellspacing="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:white;width:600px;">
                    <tr>
                    <td align="left" style="padding:0;Margin:0">
                    <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                        <tr>
                        <td align="center" valign="top" style="padding:0;Margin:0;width:600px">
                        <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                            <tr>
                            <td align="center" class="es-m-p5b es-m-p10l es-m-p10r" style="padding:0;Margin:0;padding-top:5px;padding-right:80px;padding-left:80px"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:21px;letter-spacing:0;color:#238D3B;font-size:14px">You can understand the main points ​of concrete speech or writing on routine matters such as work and school.</p></td>
                            </tr>
                            <tr>
                            <td align="center" style="padding:15px;Margin:0;font-size:0" bgcolor="transparent">
                            <table border="0" width="65%" height="100%" cellpadding="0" cellspacing="0" class="es-spacer" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                                <tr>
                                </tr>
                            </table></td>
                            </tr>
                        </table></td>
                        </tr>
                    </table></td>
                    </tr>
                    <tr>
                    <td class="es-m-p0" align="left" style="padding:10px;Margin:0">
                    <table cellpadding="0" cellspacing="0" class="esdev-mso-table" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:560px">
                        <tr>
                            ${container[studentI][syllabiI]}
                          </tr>
                          </table></td>
                          </tr>
                      </table></td>
                      </tr>
                  </table>
        `
      });

      if (studentI == 0)
      {
        welcome[studentI] =
        `
        <tr>
        <td align="center" class="es-infoblock" style="padding:0;Margin:0;font-size:0px"><a target="_blank" style="mso-line-height-rule:exactly;text-decoration:underline;color:#CCCCCC;font-size:12px"><img src="${BASE_URL}/assets/images/assessment/parents.png" alt="parent" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none;border-radius:5px" title="Logo" height="160"></a></td>
        </tr>
        `

        // <td align="center" class="es-m-txt-c" style="padding:5px;Margin:0;font-size:0px"><a target="_blank" href="https://network.com/" style="mso-line-height-rule:exactly;text-decoration:underline;color:#2D3142;font-size:18px"><img src="https://echtwuw.stripocdn.email/content/guids/CABINET_f5aaf91585be4428db8fc30ad6158f1e3fa05a72e8f62dbf5aee5160a250a6d4/images/logo_with_bg2x.png" alt="" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none;border-radius:45px" title="" width="100"></a></td>
        logo[studentI] =
        `
        <tr>
        <td align="center" class="es-m-txt-c" style="padding:5px;Margin:0;font-size:0px"><a target="_blank" href="https://network.com/" style="mso-line-height-rule:exactly;text-decoration:underline;color:#2D3142;font-size:18px"><img src="${BASE_URL}/assets/images/assessment/logo_with_bg@2x.png" alt="" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none;border-radius:45px" title="" width="100"></a></td>
        </tr>
        `

        clientName[studentI] =
        `
        <tr>
        <td align="center" class="es-m-txt-c" style="padding:20px;Margin:0"><h3 style="Margin:0;font-family:Imprima, Arial, sans-serif;mso-line-height-rule:exactly;letter-spacing:0;font-size:28px;font-style:normal;font-weight:bold;line-height:42px;color:#A93926"><strong>Assalamu Alaikum ${this.client.firstName}!</strong></h3><h3 style="Margin:0;font-family:Imprima, Arial, sans-serif;mso-line-height-rule:exactly;letter-spacing:0;font-size:28px;font-style:normal;font-weight:bold;line-height:42px;color:#A93926"><strong></strong></h3></td>
        </tr>
        `
      }

      else
      {
        logo[studentI] = ``
        welcome[studentI] = ``
        clientName[studentI] = ``
      }

      if (studentI == this.studentsInfo.value.length - 1)
      {
        expect[studentI] =
        `
        <!-- TODO Expect start-->
        <table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important">
        <tr>
        <td align="center" style="padding:0;Margin:0">
        <table bgcolor="#efefef" class="es-content-body" align="center" cellpadding="0" cellspacing="0" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:white;width:600px" role="none">
            <tr>
            <td align="left" style="padding:20px;Margin:0">
            <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                <tr>
                <td align="center" valign="top" style="padding:0;Margin:0;width:600px">
                <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
                    <tr>
                    </tr>
                    <tr>
                    <td align="center" style="padding:0;Margin:0">
                    <div style="margin:auto;width:90%">
                        <h5 style="Margin:0;font-family:Imprima, Arial, sans-serif;mso-line-height-rule:exactly;letter-spacing:0;font-size:20px;font-style:normal;font-weight:bold;line-height:24px;color:#333333;text-align:center;margin:10px auto">What you should expect next</h5>
                        <div class="expect" style="margin:auto;display:flex;justify-content:center">
                        <div style="width:100%"><img style="display:block;font-size:18px;border:0;outline:none;text-decoration:none;margin:auto" width="121px" alt="schedule" src="${BASE_URL}/assets/images/assessment/calendar.png">
                        <p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#AF372A;font-size:18px;font-weight:bold;margin:0px auto;width:150px">Receive a schedule within 48 Hours</p>
                        </div>
                        <div style="width:100%;margin-top:60px"><img src="${BASE_URL}/assets/images/assessment/right-arrow.png" style="display:block;font-size:18px;border:0;outline:none;text-decoration:none">
                        </div>
                        <div style="width:100%"><img style="display:block;font-size:18px;border:0;outline:none;text-decoration:none;margin:auto" width="121px" alt="learning" src="${BASE_URL}/assets/images/assessment/book.png">
                        <p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:27px;letter-spacing:0;color:#AF372A;font-size:18px;font-weight:bold;margin:0px auto;width:150px">Start learning right away!</p>
                        </div>
                        </div>
                    </div></td>
                    </tr>
                    <tr style="display:none;">
                    <td align="center" style="Margin:0;padding-top:35px;padding-right:25px;padding-bottom:35px;padding-left:25px"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:21px;letter-spacing:0;color:#707070;font-size:14px"></p></td>
                    </tr>
                </table></td>
                </tr>
            </table></td>
            </tr>
        </table></td>
        </tr>
      </table>
      <!-- TODO Expect End-->
        `;
      }
      else
      {
        expect[studentI] = ``
      }

      body +=
      `
      <div dir="ltr" class="es-wrapper-color" lang="en" style="background-color:#FFFFFF"><!--[if gte mso 9]>
      <v:background xmlns:v="urn:schemas-microsoft-com:vml" fill="t">
          <v:fill type="tile" color="#ffffff"></v:fill>
      </v:background>
  <![endif]-->

  <!-- TODO Header Start -->
<table class="es-wrapper" width="100%" cellspacing="0" cellpadding="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;padding:0;Margin:0;width:100%;height:100%;background-repeat:repeat;background-position:center top;background-color:#FFFFFF">
<tr>
<td valign="top" style="padding:0;Margin:0">
<table cellpadding="0" cellspacing="0" class="es-footer" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important;background-color:transparent;background-repeat:repeat;background-position:center top">
  <tr>
  <td align="center" style="padding:0;Margin:0">
  <table bgcolor="#bcb8b1" class="es-footer-body" align="center" cellpadding="0" cellspacing="0" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:#FFFFFF;width:600px;border-width:0" role="none">
      <tr>
      <td align="left" background="https://network.com/wp-content/uploads/2022/07/e-template-footer-3.png" style="padding:0;Margin:0;padding-top:20px;padding-right:40px;padding-left:40px;background-image:url(https://network.com/wp-content/uploads/2022/07/e-template-footer-3.png);background-repeat:no-repeat;background-position:center top;background-size:cover">
      <table cellpadding="0" cellspacing="0" align="right" class="es-right" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;float:right">
          <tr>
          <td align="center" valign="top" style="padding:0;Margin:0;width:520px">
          <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
          ${welcome[studentI]}
          </table></td>
          </tr>
      </table></td>
      </tr>
  </table></td>
  </tr>
</table>
<!-- TODO Header End -->

<!-- TODO Content Start -->
<table class="es-wrapper" width="600px" cellspacing="0" cellpadding="0" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;padding:0;margin:auto;height:100%;background-repeat:repeat;background-position:center top;background-color:#FFFFFF; border: 15px solid rgb(222,238,226);">
<tr>
  <td>
<table cellpadding="0" cellspacing="0" class="es-content" align="center" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;width:100%;table-layout:fixed !important">
  <tr>
  <td align="center" style="padding:0;Margin:0">
  <table bgcolor="#efefef" class="es-content-body" align="center" cellpadding="0" cellspacing="0" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px;background-color:white;width:600px;" role="none">
      <tr>
      <td align="left" style="padding:0;Margin:0">
      <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
          <tr>
          <td align="center" valign="top" style="padding:0;Margin:0;width:600px">
          <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
              ${logo[studentI]}
          </table></td>
          </tr>
      </table></td>
      </tr>
      <tr>
      <td align="left" style="padding:0;Margin:0;">
      <table cellpadding="0" cellspacing="0" width="100%" role="none" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;border-spacing:0px">
          <tr>
          <td align="center" valign="top" style="padding:20px;Margin:0;width:520px">
          <table cellpadding="0" cellspacing="0" width="100%" bgcolor="#fafafa" style="mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:separate;border-spacing:0px;background-color:white;border-radius:10px" role="presentation">

              <!-- TODO Greetings Start -->
              ${clientName[studentI]}
              <!-- TODO Greetings end -->

              <!-- TODO Paragraph and below start -->
              <tr style="display:none;">
              <td align="center" style="padding:0;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:24px !important;letter-spacing:0;color:#2D3142;font-size:16px"></p></td>
              </tr>
              <tr>
              <td align="center" style="padding:15px;Margin:0"><p style="Margin:0;mso-line-height-rule:exactly;font-family:Imprima, Arial, sans-serif;line-height:24px !important;letter-spacing:0;color:#2D3142;font-size:16px"><strong>Below is a summary of ${student.firstName}'s assessment results</strong></p></td>
              </tr>
              </table></td>
              </tr>
              </table></td>
              </tr>
              </table></td>
              </tr>
              </table>
              <!-- TODO Paragraph and below end -->

              <!-- TODO Placement -->
              ${students[studentI]}

              <!-- TODO Expect -->
              ${expect.join('')}
        </td>
        </tr>
    </table>
<!-- TODO Content End -->
      `;
    });

    const reportEmail =
    `
    <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
    <html dir="ltr" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en">
    <head>
    <meta content="width=device-width, initial-scale=1" name="viewport">
    <meta charset="UTF-8">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta content="telephone=no" name="format-detection">
    <title></title><!--[if (mso 16)]>
        <style type="text/css">
        a {text-decoration: none;}
        </style>
        <![endif]--><!--[if gte mso 9]><style>sup { font-size: 100% !important; }</style><![endif]--><!--[if gte mso 9]>
    <xml>
        <o:OfficeDocumentSettings>
        <o:AllowPNG></o:AllowPNG>
        <o:PixelsPerInch>96</o:PixelsPerInch>
        </o:OfficeDocumentSettings>
    </xml>
    <![endif]--><!--[if !mso]><!-- -->
    <link href="https://fonts.googleapis.com/css2?family=Imprima&display=swap" rel="stylesheet"><!--<![endif]-->
    <style type="text/css">
    .rollover:hover .rollover-first {
    max-height:0px!important;
    display:none!important;
    }
    .rollover:hover .rollover-second {
    max-height:none!important;
    display:inline-block!important;
    }
    .rollover div {
    font-size:0px;
    }
    u + .body img ~ div div {
    display:none;
    }
    #outlook a {
    padding:0;
    }
    span.MsoHyperlink,
    span.MsoHyperlinkFollowed {
    color:inherit;
    mso-style-priority:99;
    }
    a.es-button {
    mso-style-priority:100!important;
    text-decoration:none!important;
    }
    a[x-apple-data-detectors] {
    color:inherit!important;
    text-decoration:none!important;
    font-size:inherit!important;
    font-family:inherit!important;
    font-weight:inherit!important;
    line-height:inherit!important;
    }
    .es-desk-hidden {
    display:none;
    float:left;
    overflow:hidden;
    width:0;
    max-height:0;
    line-height:0;
    mso-hide:all;
    }
    .circle 
    {
        display: flex;
        width: 50px;
        height: 50px;
        border-radius: 50%;
        justify-content: center;
        align-items: center;
        font-size: 16px;
        font-weight: bold;
    }
    .es-button-border:hover > a.es-button {
    color:#ffffff!important;
    }
    @media only screen and (max-width:600px) {.special_width{width:min-content !important;}  .es-m-p10r { padding-right:10px!important } .es-m-p5b { padding-bottom:5px!important } .es-m-p10l { padding-left:10px!important } .es-m-p0 { padding:0px!important } .es-m-p5 { padding:5px!important } .es-m-p5 { padding:5px!important } *[class="gmail-fix"] { display:none!important } p, a { line-height:150%!important } h1, h1 a { line-height:120%!important } h2, h2 a { line-height:120%!important } h3, h3 a { line-height:120%!important } h4, h4 a { line-height:120%!important } h5, h5 a { line-height:120%!important } h6, h6 a { line-height:120%!important } h1 { font-size:38px!important; text-align:left } h2 { font-size:32px!important; text-align:left } h3 { font-size:28px!important; text-align:left } h4 { font-size:32px!important; text-align:left } h5 { font-size:28px!important; text-align:left } h6 { font-size:24px!important; text-align:left } .es-header-body h1 a, .es-content-body h1 a, .es-footer-body h1 a { font-size:38px!important } .es-header-body h2 a, .es-content-body h2 a, .es-footer-body h2 a { font-size:32px!important } .es-header-body h3 a, .es-content-body h3 a, .es-footer-body h3 a { font-size:28px!important } .es-header-body h4 a, .es-content-body h4 a, .es-footer-body h4 a { font-size:32px!important } .es-header-body h5 a, .es-content-body h5 a, .es-footer-body h5 a { font-size:28px!important } .es-header-body h6 a, .es-content-body h6 a, .es-footer-body h6 a { font-size:24px!important } .es-menu td a { font-size:22px!important } .es-header-body p, .es-header-body a { font-size:22px!important } .es-content-body p, .es-content-body a { font-size:22px!important } .es-footer-body p, .es-footer-body a { font-size:22px!important } .es-infoblock p, .es-infoblock a { font-size:20px!important } .es-m-txt-c, .es-m-txt-c h1, .es-m-txt-c h2, .es-m-txt-c h3, .es-m-txt-c h4, .es-m-txt-c h5, .es-m-txt-c h6 { text-align:center!important } .es-m-txt-r, .es-m-txt-r h1, .es-m-txt-r h2, .es-m-txt-r h3, .es-m-txt-r h4, .es-m-txt-r h5, .es-m-txt-r h6 { text-align:right!important } .es-m-txt-j, .es-m-txt-j h1, .es-m-txt-j h2, .es-m-txt-j h3, .es-m-txt-j h4, .es-m-txt-j h5, .es-m-txt-j h6 { text-align:justify!important } .es-m-txt-l, .es-m-txt-l h1, .es-m-txt-l h2, .es-m-txt-l h3, .es-m-txt-l h4, .es-m-txt-l h5, .es-m-txt-l h6 { text-align:left!important } .es-m-txt-r img, .es-m-txt-c img, .es-m-txt-l img { display:inline!important } .es-m-txt-r .rollover:hover .rollover-second, .es-m-txt-c .rollover:hover .rollover-second, .es-m-txt-l .rollover:hover .rollover-second { display:inline!important } .es-m-txt-r .rollover div, .es-m-txt-c .rollover div, .es-m-txt-l .rollover div { line-height:0!important; font-size:0!important } .es-spacer { display:inline-table } a.es-button, button.es-button { font-size:26px!important; line-height:120%!important } a.es-button, button.es-button, .es-button-border { display:block!important } .es-m-fw, .es-m-fw.es-fw, .es-m-fw .es-button { display:block!important } .es-m-il, .es-m-il .es-button, .es-social, .es-social td, .es-menu { display:inline-block!important } .es-adaptive table, .es-left, .es-right { width:100%!important } .es-content table, .es-header table, .es-footer table, .es-content, .es-footer, .es-header { width:100%!important; max-width:600px!important } .adapt-img { width:100%!important; height:auto!important } .es-mobile-hidden, .es-hidden { display:none!important } .es-desk-hidden { width:auto!important; overflow:visible!important; float:none!important; max-height:inherit!important; line-height:inherit!important } tr.es-desk-hidden { display:table-row!important } table.es-desk-hidden { display:table!important } td.es-desk-menu-hidden { display:table-cell!important } .es-menu td { width:1%!important } table.es-table-not-adapt, .esd-block-html table { width:auto!important } .es-social td { padding-bottom:10px } .h-auto { height:auto!important } a.es-button, button.es-button { border-top-width:15px!important; border-bottom-width:15px!important } .img-1439 { width:100px!important } .img-5896 { width:79px!important } .img-2964 { height:112px!important } .img-4474 { height:46px!important } .img-5859 { width:138px!important } .img-5900 { height:62px!important } .img-4963 { width:77px!important } .img-9669 { width:77px!important } .img-1954 { height:112px!important } .img-6978 { width:79px!important } .es-text-4197 .es-text-mobile-size-12 { font-size:20px!important; line-height:150%!important } .p-width p {font-size: 13px!important} .p-width .link {font-size: 14px!important} .circle {width: 40; height: 40; font-size: 12px; }

}
    </style>
    </head>
    <body class="body" style="width:100%;height:100%;padding:0;Margin:0">
      ${body}
      ${Footer2}
    `;

    await this._gmail.sendEmail(this.notificationEmails, 'support@network.com',  ' Network', `${this.client.firstName}'s assessment report is here!`,
    reportEmail, 'support', null, null).then(() => {
      this.addDBLog({info: 'email sent to client'});
    }).catch(() => this.addDBLog({info: 'failed to send email'}));


    this.createTaskInClickUp();
  }

  createTaskInClickUp(): void
  {
    let students = [];
    let description ;
    let days = [];
    let times = [[]];
    let syllabus = [[]];
    let studentData = [];

    description =
    `
    Client : ${this.client.firstName + ' ' + this.client.lastName}
    Email  : ${this.client.email}
    Id : ${this.client.id}
    Phone : ${this.client.phone1}
    Address : ${this.client.address}
    ZipCode : ${this.client.zipCode}
    ` +
    (this.studentsInfo.value[0].assessmentData.plan ? `Plan: ${this.studentsInfo.value[0].assessmentData.plan}` : '');

    this.studentsInfo.value.forEach((student, studentI) => {
      studentData[studentI] =
      `
      -------------------------------
      Student : ${student.firstName + ' ' + student.lastName}
      Id : ${student.id}
      Gender : ${student.gender}
      Birth Date : ${CustomUtils.formatDate(student.birthDate, 0)}
      ${this.studentAge[studentI] >=20? 'Specific goals or objectives' : 'Favorite Cartoon / Superhero'} : ${student.assessmentData.favorites.cartoon}
      ${this.studentAge[studentI] >=20? 'Periodic assessments or informal / conversational feedback' : 'Favorite Sport / Game'} : ${student.assessmentData.favorites.game}
      ${this.studentAge[studentI] >=20? 'Visual aids, repetitive practice, interactive discussions / another method' : 'Favorite School Grade'}': ${student.assessmentData.favorites.schoolGrade}
      ${this.studentAge[studentI] >=20? 'Qualities / characteristics in an educator' : 'Favorite School Subject'} : ${student.assessmentData.favorites.schoolSubject}
      `;

      student.assessmentData.syllabus.forEach((syllabi, syllabiI) => {
        days[studentI] = '';
        Object.keys(student.assessmentData.availableDays).forEach((day, daysI) => {
          days[studentI] = days[studentI] || '';
          times[studentI] = times[studentI] || [];
          times[studentI][daysI] = '';

          student.assessmentData.availableDays[day].forEach((time, timeI) => {

            times[studentI][daysI] +=
            `
            ${time},
            `
          });

          days[studentI] +=
          `
           ${day}(${times[studentI][daysI]})
          `;
        })

        syllabus[studentI] = syllabus[studentI] || [];
        syllabus[studentI][syllabiI] = [];
        syllabus[studentI][syllabiI] +=
        `
        syllabus ${syllabiI+1} : ${syllabi.syllabi}
        Hours Per Week : ${syllabi.lessonsHoursPerWeek} ${syllabi.lessonsHoursPerWeek > 1 ? 'Hours' : 'Hour'}
        Sessions Per Week : ${syllabi.sessionsPerWeek} ${syllabi.lessonsHoursPerWeek > 1 ? 'Sessions' : 'Session'}
        Session Duration : ${syllabi.sessionsDuration} Minutes
        `;
      });

      description +=
      `
      ${studentData[studentI]}
      ${syllabus[studentI]}
      Tentative Start Date: ${student.assessmentData.startDate ? CustomUtils.formatDate(student.assessmentData.startDate, 16) : 'None'}
      Available Days & Times: ${days[studentI]? days[studentI].replace(/\n\s+/g, ' ') : 'None'}
      `;
    });

    const custom_fields = [
        // {
        //     "id": "1b27f3c8-bc51-419f-a001-3da7398ea115",   //studentPlan
        //     "value": this.studentsInfo.value[0].assessmentData.plan || ''
        // },
        {
            "id": "7deadf9e-f740-4796-a0d4-c46984be283e",   //client email
            "value": this.client.email.split(',')[0] || ''
        },
        // {
        //     "id": "caa9cf9f-c37e-47c7-8fe1-bfadf5adda84", //academicAdvisor
        //     "value": this.client.academicAdvisor || ''
        // },
        {
            "id": "26912aa2-a340-4c32-a6df-5fda51a4324f", //Evaluator Teacher
            "value": this._auth.currentUserFromDB.value.username || ''
        },
    ];

      if ( this.client.academicAdvisor) 
      {
          custom_fields.push({
            "id": "caa9cf9f-c37e-47c7-8fe1-bfadf5adda84", //academicAdvisor
            "value": this.client.academicAdvisor
          })
      }

      if (this.studentsInfo.value[0].assessmentData.plan == 'Simple') 
      {
          custom_fields.push({
              "id": "f102c81b-648d-4661-a8ff-47a4602d72f3",     //Pricing Plan
              "value": "d9baf7cb-01b0-4ade-b576-f28c6b45abf0"  //Simple
          })
      }
      else if (this.studentsInfo.value[0].assessmentData.plan == 'Essentials') 
      {
          custom_fields.push({
              "id": "f102c81b-648d-4661-a8ff-47a4602d72f3",     //Pricing Plan
              "value": "b0fc5012-31c5-42fc-a77b-e219c7f34ce8"  //Essentials
          })
      }
      else if (this.studentsInfo.value[0].assessmentData.plan == 'Pro') 
      {
          custom_fields.push({
              "id": "f102c81b-648d-4661-a8ff-47a4602d72f3",     //Pricing Plan
              "value": "72a52dc3-55cf-4f09-b09e-c79786e6387e"  //Pro
          })
      }
      else if (this.studentsInfo.value[0].assessmentData.plan == 'Elite') 
      {
          custom_fields.push({
              "id": "f102c81b-648d-4661-a8ff-47a4602d72f3",     //Pricing Plan
              "value": "0fd2cad9-5f56-477a-be43-a258e9401e15"  //Elite
          })
      }
      else 
      {
          custom_fields.push({
              "id": "f102c81b-648d-4661-a8ff-47a4602d72f3",     //Pricing Plan
              "value": "c7188c57-32de-4843-840e-824efd484732"  //None
          })
      }
   

    days = this.studentsInfo.value.map(student => student.assessmentData.startDate);

    const dueDate = Math.min(...days) || null;

    this.addDBLog({info: 'before create task', data: description});

      this._clickupService.createTask(ClickUpConstants.clientAssessmentData, `${this.client.id} - ${this.client.firstName + ' ' + this.client.lastName}`, description, [], custom_fields, [], '', 3, dueDate)
      .then((res) => {

        this.addDBLog({info: 'create task', taskSent: res, data: description, request: JSON.stringify([ClickUpConstants.clientAssessmentData, `${this.client.id} - ${this.client.firstName + ' ' + this.client.lastName}`, description, [], custom_fields, [], '', 3, dueDate])});

        if (res)
        {
          console.log('Task created successfully !');
          this.isLoading = false;
          this.stepper.next();
          // this._appObserver.onSuccess('Task created successfully !');
        }
        else
        {
          this.isLoading = false;
          this.alertMessage.next('Failed to create task, try again !');
          throw 'Error';
        }
      })
      .catch(() => {
        this.addDBLog({info: 'failed to create task', data: description});
        // this._appObserver.onFailure('Failed to create task, try again !');
        this.alertMessage.next('Failed to create task, try again !');
        this.isLoading = false;
        throw 'Error';
      });
  }
  //---------------------------------------------------------------------
  changeRevisionPages(ev): void
  {
    const f = this.memorizationPlacementForm.get('revisionPages') as FormControl;
    if (+ev.target.value>2) f.patchValue(2);
    else if (+ev.target.value<0.5) f.patchValue(0.5);
  }
  //---------------------------------------------------------------------
  changeJuz(ev): void
  {
    const f = this.memorizationPlacementForm.get('wantedJuz') as FormControl;
    if (+ev.target.value>30) f.patchValue(30);
    else if (+ev.target.value<1) f.patchValue(1);
  }

  setTypeInfo(subjectName: string, type: string): void
  {
    if(subjectName)
      return this.sub.find(tag => tag.subject === subjectName)['types'][type];
  }

  ngOnDestroy(): void
  {
      this._unsubscribeAll.next(null);
      this._unsubscribeAll.complete();
      this.placementProgress.next([]);
      this.alertMessage.next(null);
      this._assessment.currentQuestions.next([]);
      this.clientStudents.next(null);
  }

  // use this fun if you want to load lessons to auto select of the next evaluation of logged in teacher
  //return time in days, hours, minutes and seconds
  // private _secondsToRemaining(seconds): any {
  //   const timeLeft = moment.duration(seconds, 'seconds');

  //   return {
  //       days   : timeLeft.asDays().toFixed(0),
  //       hours  : this.timeFormat(timeLeft.hours()),
  //       minutes: this.timeFormat(timeLeft.minutes()),
  //       seconds: this.timeFormat(timeLeft.seconds())
  //   };
  // }
}
