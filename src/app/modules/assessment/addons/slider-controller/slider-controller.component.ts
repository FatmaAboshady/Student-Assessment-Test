import { Component, OnInit, Input } from '@angular/core';
import { Colors } from '../../models/colors';
import { NgClass, NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper';

@Component({
    selector: 'app-slider-controller',
    templateUrl: './slider-controller.component.html',
    styleUrls: ['./slider-controller.component.scss'],
    standalone: true,
    imports: [NgIf, MatButtonModule, MatStepperModule, MatButtonModule, NgClass]
})

export class SliderControllerComponent implements OnInit {
  colors: object = Colors;
  selectedBgColor: string = '';
  selectedFontColor: string = '';
  @Input() control: string;
  @Input() disabled: boolean;
  @Input() answered: boolean;
  @Input() flag: boolean;
  @Input() color: string = 'red';

  constructor() {}

  ngOnInit(): void {
    this.setColor();
  }

  ngOnChanges() {
    this.setColor();
  }

  setColor() {
    this.selectedBgColor = this.color
      ? this.colors[this.color].background
      : this.colors['red'].background;
    
    this.selectedFontColor = this.color
      ? this.colors[this.color].font
      : this.colors['red'].font;
  }
}
