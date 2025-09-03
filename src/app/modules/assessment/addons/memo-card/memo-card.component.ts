import { Component, OnInit, Input, ViewEncapsulation, Output, EventEmitter, OnChanges } from '@angular/core';
import { Colors } from '../../models/colors';
import { SubjectTag, Tags } from '../../models/subject-tag';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-memo-card',
  templateUrl: './memo-card.component.html',
  styleUrls: ['./memo-card.component.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [NgClass, NgIf, MatChipsModule, MatIconModule, FormsModule, NgFor]
})
export class MemoCardComponent implements OnInit, OnChanges {
  @Input() rows: number = 5;
  @Input() cols: number = 30;
  @Input() border: boolean = false;
  @Input() placeholder: string = '';
  @Input() color: string = '';
  @Input() selected: string = '';

  @Input() retrievedSubjects: string[] = [];
  @Input() retrievedGoals: string;

  @Output() selectedTextEvent: EventEmitter<string> = new EventEmitter<string>();

  @Output() subjects: EventEmitter<string[]> = new EventEmitter<string[]>();
  @Output() goals: EventEmitter<string> = new EventEmitter<string>();

  colors: object = Colors;

  chips: SubjectTag = Tags;

  selectedSubjects: string[] = [];
  mainContent = '';

  constructor() { }

  ngOnInit(): void {}

  ngOnChanges(): void {
    this.selectedSubjects = this.retrievedSubjects;

    if (this.placeholder === 'I want to memorize Quran by the age of ...')
    {
      const selectedGoals = this.chips
                                .filter(chip => this.selectedSubjects.some(subject => subject === chip.subject))
                                .map(chip => chip.label);

      const textedGoals = this.selected.split(', ').filter(goal => !selectedGoals.includes(goal));
      this.selected = textedGoals.join(', ');
    }
  }

  setSelectedText(value: string): void
  {
    this.mainContent = value;
    this.selectedTextEvent.emit(value);
  }

  toggleChips(subjectName: string): string[] {
    if (this.selectedSubjects.includes(subjectName))
    {
      return this.selectedSubjects = this.selectedSubjects.filter(selectedChip => selectedChip !== subjectName);
    }
    else
    {
      this.selectedSubjects.push(subjectName);
    }
  }

  emitSubject(): void {
    this.subjects.emit(this.selectedSubjects);
  }

  handleGoals(goal?: string, flag?: boolean): void {
    if (this.placeholder === 'I want to memorize Quran by the age of ...')
    {
      let combinedSubjectsAndGoals = [...this.selectedSubjects];
      combinedSubjectsAndGoals = this.chips
                                    .filter(chip => this.selectedSubjects.some(subject => subject === chip.subject))
                                    .map(chip => chip.label);

      let subjects = [...combinedSubjectsAndGoals];

      if (this.selected && !subjects.includes(this.selected)) subjects.push(this.selected);

      if (goal)
      {

        subjects = [...combinedSubjectsAndGoals];
        const goals  = goal.split(', ');

        if (goals)
        {
          goals.forEach((goal) => {
            if (!subjects.includes(goal)) subjects.push(goal);
          });
        }
      }

      if (!goal && flag && this.selected) subjects = [...combinedSubjectsAndGoals];

      this.goals.emit(subjects.join(', '));
    }
  }
}
