import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoGlobal } from './shared/aviso/aviso';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AvisoGlobal],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
