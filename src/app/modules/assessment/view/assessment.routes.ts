import { Routes } from '@angular/router';
import { AssessmentComponent } from './assessment.component';

export default [
    {
        path: ':id',
        component: AssessmentComponent
      },
      {
        path: '',
        component: AssessmentComponent
      }
] as Routes;
