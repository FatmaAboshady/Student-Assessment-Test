import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { Colors } from '../../models/colors';
import { Avatar } from './Avatar';
import { NgClass, NgFor } from '@angular/common';
@Component({
  selector: 'app-avatars-list',
  templateUrl: './avatars-list.component.html',
  standalone: true,
  imports: [NgFor, NgClass]

})
export class AvatarsListComponent implements OnInit {
  colors: object = Colors;

  avatars: Avatar[] = [
    {
        src: "assets/images/assessment/avatars/avatar-generic-0.png",
        name: "Boy-2",
    },
    {
        src: "assets/images/assessment/avatars/avatar-boy-1.svg",
        name: "Boy-1",
    },
    {
      src: "assets/images/assessment/avatars/avatar-boy-3.svg",
      name: "Boy-3",
    },
    {
      src: "assets/images/assessment/avatars/avatar-boy-4.svg",
      name: "Boy-4",
    },
    {
      src: "assets/images/assessment/avatars/avatar-girl-1.svg",
      name: "Girl-1",
    },
    {
      src: "assets/images/assessment/avatars/avatar-girl-2.svg",
      name: "Girl-2",
    },
    {
      src: "assets/images/assessment/avatars/avatar-girl-3.svg",
      name: "Girl-3",
    },
    {
      src: "assets/images/assessment/avatars/avatar-grandfather.svg",
      name: "Grandfather",
    },
    {
      src: "assets/images/assessment/avatars/avatar-grandmother.svg",
      name: "Grandmother",
    },
    {
      src: "assets/images/assessment/avatars/avatar-man-1.svg",
      name: "Man-1",
    },
    {
      src: "assets/images/assessment/avatars/avatar-man-2.svg",
      name: "Man-2",
    },
    {
      src: "assets/images/assessment/avatars/avatar-man-3.svg",
      name: "Man-3",
    },
    {
      src: "assets/images/assessment/avatars/avatar-woman-1.svg",
      name: "Woman-1",
    },
    {
      src: "assets/images/assessment/avatars/avatar-woman-2.svg",
      name: "Woman-2",
    },
    {
      src: "assets/images/assessment/avatars/avatar-woman-3.svg",
      name: "Woman-3",
    }
  ];

  @Input() selected: string = '';
  @Input() color: string = '';

  @Output() selectedAvatarEvent: EventEmitter<Avatar> =
    new EventEmitter<Avatar>();

  constructor() { }

  ngOnInit(): void {
  }

  setSelectedAvatar(avatar: Avatar): void {
    this.selected = avatar.src;
    this.selectedAvatarEvent.emit(avatar);
  }
}
