import { Component, OnInit, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideSave } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { Rol, UsuarioRequest } from '../../../core/models';
import { Usuarios } from '../../../core/services/usuarios';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';

/** A16: crear (/admin/usuarios/nuevo) y editar (/admin/usuarios/:id/editar) un usuario. */
@Component({
  selector: 'app-formulario-usuario',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, LucideSave],
  templateUrl: './formulario-usuario.html',
  styleUrl: './formulario-usuario.scss',
})
export class FormularioUsuario implements OnInit {
  private readonly usuarios = inject(Usuarios);
  private readonly avisos = inject(Avisos);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Solo tiene valor al editar. */
  readonly id = input<string>();

  // Las mismas reglas que UsuarioRequest en el back
  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    // Obligatoria al crear; al editar, vacía = no se cambia (se ajusta en ngOnInit)
    password: ['', [Validators.minLength(8), Validators.maxLength(64)]],
    rol: this.fb.control<Rol>('USER'),
    activo: [true],
  });

  ngOnInit(): void {
    if (this.id()) {
      // El username es el sub del JWT: no se puede cambiar (el back lo ignora en el PUT)
      this.form.controls.username.disable();
      this.cargar();
    } else {
      this.form.controls.password.addValidators(Validators.required);
    }
  }

  cargar(): void {
    this.usuarios.obtener(Number(this.id())).subscribe({
      next: (u) =>
        this.form.patchValue({
          nombre: u.nombre,
          apellidos: u.apellidos ?? '',
          username: u.username,
          email: u.email,
          rol: u.rol,
          activo: u.activo,
        }),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const d = this.form.getRawValue();
    const request: UsuarioRequest = {
      nombre: d.nombre.trim(),
      apellidos: d.apellidos.trim(),
      username: d.username.trim(),
      email: d.email.trim(),
      // Vacía no se envía: el back no la cambia (y @Size(min = 8) no salta con null)
      password: d.password || undefined,
      rol: d.rol,
      activo: d.activo,
    };

    const peticion = this.id()
      ? this.usuarios.editar(Number(this.id()), request)
      : this.usuarios.crear(request);
    peticion.subscribe({
      next: (u) => {
        this.avisos.mostrar('Usuario guardado', 'exito');
        this.router.navigate(['/admin/usuarios', u.id]);
      },
      // 409: username o email repetidos, o el admin intenta quitarse su propio rol
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
