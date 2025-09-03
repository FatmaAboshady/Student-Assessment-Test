import { Component, OnInit, Input } from '@angular/core';
import { Colors } from '../../models/colors';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-grade-circle',
  templateUrl: './grade-circle.component.html',
  standalone: true,
  imports: [NgClass]
})
export class GradeCircleComponent implements OnInit {
  @Input() value: string;
  @Input() sizeClasses: string = "w-12 h-12 md:w-14 md:h-14 lg:w-16	lg:h-16";
  @Input() state: string;
  constructor() { }

  ngOnInit(): void {
  }

}
