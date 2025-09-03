import { Component, OnInit, Input } from '@angular/core';
import moment from 'moment';
import { Colors } from '../../models/colors';
import { NgClass, NgFor } from '@angular/common';
import { ProfileAvatarComponent } from '../profile-avatar/profile-avatar.component';

@Component({
  selector: 'app-profile-card',
  templateUrl: './profile-card.component.html',
  styleUrls: ['./profile-card.component.scss'],
  standalone: true,
  imports: [NgClass, ProfileAvatarComponent, NgFor]

})
export class ProfileCardComponent implements OnInit {
  colors: object = Colors;
  age: number;

  @Input() imageSrc: string = '';
  @Input() name: string = '';
  @Input() subjects: string[] = [];
  @Input() birthDate: moment.Moment = null;
  @Input() color: string;

  constructor() { }

  ngOnInit(): void { }

  ngOnChanges() {
    this.setAge();
  }

  setAge(): void {
    if(this.birthDate) {
      this.age = moment().diff(this.birthDate, 'years');
    }
  }
}
