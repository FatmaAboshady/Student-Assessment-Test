import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AssessmentComponent } from "./modules/assessment/view/assessment.component";

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AssessmentComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'assessment-system';
}
