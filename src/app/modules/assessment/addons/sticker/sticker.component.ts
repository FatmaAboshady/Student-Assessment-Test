import { Component, OnInit, Input } from '@angular/core';
import { Colors } from '../../models/colors';
import { NgClass, NgIf } from '@angular/common';

@Component({
  selector: 'app-sticker',
  templateUrl: './sticker.component.html',
  standalone: true,
  imports: [NgClass, NgIf]
})
export class StickerComponent implements OnInit {
  colors: object = Colors;
  @Input() stickerType: string = 'color';
  @Input() stickerValue: string='red';
  @Input() selected: boolean = false;
  @Input() customSize: string = 'w-9 h-9 md:w-10 md:h-10';
  constructor() { }

  ngOnInit(): void {
  }

}
