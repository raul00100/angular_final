import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-home',
  templateUrl: './home.html',
  host: { class: 'block min-h-screen w-full' },
})
export class Home {}
