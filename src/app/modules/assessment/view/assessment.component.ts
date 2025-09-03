import { Component, OnInit, ViewEncapsulation, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import {FuseAlertComponent, FuseAlertType} from '@fuse/components/alert';
import {AssessmentService} from '../services/assessment.service';
import {fuseAnimations} from '@fuse/animations';
import { StudentInfoComponent } from '../components/student-info/student-info.component';
import { FuseFullscreenComponent } from '@fuse/components/fullscreen';
import { NgIf } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-assessment',
  templateUrl: './assessment.component.html',
  styleUrls: ['./assessment.component.scss'],
  encapsulation: ViewEncapsulation.None,
  animations     : fuseAnimations,
  standalone: true,
  imports: [StudentInfoComponent, FuseFullscreenComponent, FuseAlertComponent, NgIf]
})
export class AssessmentComponent implements OnInit, OnDestroy {
  @ViewChild('assessmentContainer', {static: true}) assessment: ElementRef;
  selectedElement: HTMLElement;

  alert: { type: FuseAlertType; message: string } = {
    type   : 'success',
    message: ''
};

showAlert = this._assessment.showAlert;
alertMessage = this._assessment.alertMessage;

private _unsubscribeAll: Subject<any> = new Subject<any>();

constructor(private _assessment: AssessmentService) { }

  ngOnInit(): void {
    this.selectedElement = this.assessment.nativeElement as HTMLElement;

    this.alertMessage.pipe(takeUntil(this._unsubscribeAll)).subscribe((message)=> {
        if(message) this.showAlert.next(true);

        if (message === 'Address validated!') this.alert.type = 'success';
        else this.alert.type = 'error';

        setTimeout(() => this.showAlert.next(false), 7000);
    })
  }

  ngOnDestroy(): void
  {
    this._unsubscribeAll.next(null);
    this._unsubscribeAll.complete();
  }
}
