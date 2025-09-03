import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { Colors } from '../../models/colors';
import { NgClass } from '@angular/common';

@Component({
    selector: 'app-gender-selector',
    templateUrl: './gender-selector.component.html',
    standalone: true,
    imports: [NgClass]
})
export class GenderSelectorComponent implements OnInit {
    colors: object = Colors;

    @Input() gender: string = '';
    @Input() color: string = '';

    @Output() selectedGenderEvent: EventEmitter<string> =
        new EventEmitter<string>();

    constructor() {}

    ngOnInit(): void {}

    setSelectedGender(value: string): void {
      this.gender = value;
      this.selectedGenderEvent.emit(value);
      console.log(this.gender);
    }
}
