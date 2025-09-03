import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { Colors } from '../../models/colors';
import { KeyValuePipe, NgClass, NgFor } from '@angular/common';

@Component({
    selector: 'app-color-pallete',
    templateUrl: './color-pallete.component.html',
    standalone: true,
    imports: [NgFor, NgClass, KeyValuePipe]
})
export class ColorPalleteComponent implements OnInit {
    colors: object = Colors;

    @Input() selected: string = '';
    @Output() selectedColorEvent: EventEmitter<string> =
        new EventEmitter<string>();

    constructor() {}

    ngOnInit(): void {}

    setSelectedColor(color: string): void {
        this.selected = color;
        this.selectedColorEvent.emit(color);
    }
}
