import { Component, OnInit, Input, ViewEncapsulation, Output, EventEmitter } from '@angular/core';
import { Color } from 'exceljs';
import { Colors } from '../../models/colors';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-lessons-timetable',
  templateUrl: './lessons-timetable.component.html',
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [NgFor, NgIf, MatIconModule, NgTemplateOutlet]
})
export class LessonsTimetableComponent implements OnInit {
  colors: object = Colors;

  @Input() selectedDays: Array<Array<string>> = null;
  @Input() color: Color;

  @Output() selectedTimes: EventEmitter<any> =
  new EventEmitter<any>();

  constructor() { }

  ngOnInit(): void { }

  addDay(day: string): void {
    this.selectedDays[day] = [];
  }

  handleTimes(newT: string, day: string): void
  {
    if (this.selectedDays.hasOwnProperty(day))
      {
        if (this.selectedDays[day].includes(newT))
        {
          this.selectedDays[day] = this.selectedDays[day].filter(t=>
            {
              return t != newT;
            })
        }
        else
        {
          this.selectedDays[day].push(newT);
        }
      }
      else
      {
        this.selectedDays[day] = [newT];
      }
  }

  refreshDay(day: string): void
  {
    this.selectedDays[day] = [];
  }

  deleteDay(day: string): void
  {
    delete this.selectedDays[day];
  }

  applyToAllDays(day: string): void
  {
    Object.keys(this.selectedDays).forEach(d => {
      if (d != day)
      {
        this.selectedDays[day].forEach(time => {
          if (!this.selectedDays[d].includes(time))
          {
            this.selectedDays[d].push(time);
          }
        });
      }
    })
  }
}
