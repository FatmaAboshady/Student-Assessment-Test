import { Component, OnInit, Input, ViewEncapsulation } from '@angular/core';
import { Colors } from '../../models/colors';
import { NgClass, NgFor } from '@angular/common';
@Component({
  selector: 'app-activities',
  templateUrl: './activities.component.html',
  standalone: true,
  imports: [NgFor, NgClass]
})
export class ActivitiesComponent implements OnInit {
  colors: object = Colors;

  @Input() color: string = '';
  
  constructor() { }

  ngOnInit(): void {
  }

}
