import { NgIf } from '@angular/common';
import { Component, OnInit, Input} from '@angular/core';

@Component({
  selector: 'app-profile-avatar',
  templateUrl: './profile-avatar.component.html',
  standalone: true,
  imports: [NgIf]
})
export class ProfileAvatarComponent implements OnInit {

  @Input() imageSrc: string = '';
  @Input() sizeClasses: string = 'h-36 w-36 p-3.5 lg:w-44 lg:h-44';

  constructor() { }

  ngOnInit(): void { }

  ngOnChanges() { }
}
