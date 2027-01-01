import { Component } from '@angular/core';
import { ApplicationForm } from '../components/application-form/application-form';

@Component({
  imports: [ApplicationForm],
  selector: 'app-home',
  templateUrl: './home.html',
})
export class Home {}
