import { DatePipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, ParamMap, Params, Router, RouterLink } from '@angular/router';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideBook,
  LucideChevronDown,
  LucideChevronUp,
  LucideChevronsUpDown,
  LucideEye,
  LucideFunnel,
  LucideMinus,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideSearchX,
  LucideTag,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import {
  EMPTY,
  Subject,
  catchError,
  combineLatest,
  debounce,
  of,
  startWith,
  switchMap,
  tap,
  timer,
} from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import {
  EstadoPregunta,
  EtiquetaResponse,
  OrdenPregunta,
  PageResponse,
  PreguntaFiltro,
  PreguntaResponse,
  TemaResponse,
  TipoPregunta,
} from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { Preguntas } from '../../../core/services/preguntas';
import { Temas } from '../../../core/services/temas';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';
import { ResaltarPipe } from '../../../shared/resaltar/resaltar';

type Direccion = 'asc' | 'desc';

/** Todo lo que se guarda en la URL. */
interface Busqueda {
  filtro: Required<PreguntaFiltro>;
  orden: OrdenPregunta;
  direccion: Direccion;
  page: number;
  size: number;
}

interface Chip {
  texto: string;
  quitar: () => void;
}

const ORDENES: { valor: OrdenPregunta; nombre: string }[] = [
  { valor: 'fechaActualizacion', nombre: 'Fecha de actualización' },
  { valor: 'enunciado', nombre: 'Enunciado' },
  { valor: 'vecesUsada', nombre: 'Veces usada' },
  { valor: 'tema', nombre: 'Tema' },
];
const TAMANOS = [6, 10, 20, 50];
const TAMANO_DEFECTO = 10;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Lee la URL. Lo que venga mal escrito se cambia por el valor por defecto. */
function leer(params: ParamMap): Busqueda {
  const texto = (nombre: string) => params.get(nombre)?.trim() ?? '';
  const entero = (valor: string) => (/^\d+$/.test(valor) ? Number(valor) : 0);
  const uno = <T extends string>(valor: string, validos: readonly T[]) =>
    validos.find((v) => v === valor);
  const [campo, direccion] = texto('sort').split(',');
  const fecha = (nombre: string) => (FECHA.test(texto(nombre)) ? texto(nombre) : '');
  let desde = fecha('desde');
  let hasta = fecha('hasta');
  if (desde && hasta && desde > hasta) {
    desde = hasta = '';
  }
  return {
    filtro: {
      texto: texto('texto'),
      tema: /^TEMA_\d+$/.test(texto('tema')) ? texto('tema') : '',
      etiquetas: texto('etiquetas').split(',').map(entero).filter(Boolean),
      tipo: uno<TipoPregunta>(texto('tipo'), ['UNICA', 'MULTIPLE']) ?? '',
      estado: uno<EstadoPregunta>(texto('estado'), ['USADA', 'HUERFANA']) ?? '',
      minUsos: entero(texto('minUsos')),
      desde,
      hasta,
    },
    orden:
      uno<OrdenPregunta>(
        campo,
        ORDENES.map((o) => o.valor),
      ) ?? 'fechaActualizacion',
    direccion: direccion === 'asc' ? 'asc' : 'desc',
    page: entero(texto('page')),
    size: TAMANOS.find((t) => t === entero(texto('size'))) ?? TAMANO_DEFECTO,
  };
}

/** Lo contrario de leer(): solo se escribe lo que no es el valor por defecto. */
function aQuery({ filtro, orden, direccion, page, size }: Busqueda): Params {
  const porDefecto = orden === 'fechaActualizacion' && direccion === 'desc';
  return {
    texto: filtro.texto || null,
    tema: filtro.tema || null,
    etiquetas: filtro.etiquetas.join(',') || null,
    tipo: filtro.tipo || null,
    estado: filtro.estado || null,
    minUsos: filtro.minUsos || null,
    desde: filtro.desde || null,
    hasta: filtro.hasta || null,
    sort: porDefecto ? null : `${orden},${direccion}`,
    page: page || null,
    size: size === TAMANO_DEFECTO ? null : size,
  };
}

const sonIguales = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function rangoDeFechas(grupo: AbstractControl): ValidationErrors | null {
  const { desde, hasta } = grupo.value;
  return desde && hasta && desde > hasta ? { rango: true } : null;
}

const fechaCorta = (iso: string) => iso.split('-').reverse().join('/');

/** A6: banco de preguntas con búsqueda avanzada. */
@Component({
  selector: 'app-banco-preguntas',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    Paginador,
    ResaltarPipe,
    LucideArrowDown,
    LucideArrowUp,
    LucideBook,
    LucideChevronDown,
    LucideChevronUp,
    LucideChevronsUpDown,
    LucideEye,
    LucideFunnel,
    LucideMinus,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideSearchX,
    LucideTag,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './banco-preguntas.html',
  styleUrl: './banco-preguntas.scss',
  host: {
    '(document:click)': 'cerrarSiEsFuera($event)',
    '(document:keydown.escape)': 'etiquetasAbierto.set(false)',
  },
})
export class BancoPreguntas {
  private readonly preguntas = inject(Preguntas);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly ordenes = ORDENES;
  readonly tamanos = TAMANOS;

  /** Todos los filtros. El orden, la página y el tamaño solo viven en la URL. */
  readonly form = this.fb.group(
    {
      texto: [''],
      tema: [''],
      etiquetas: this.fb.control<number[]>([]),
      tipo: this.fb.control<TipoPregunta | ''>(''),
      estado: this.fb.control<EstadoPregunta | ''>(''),
      minUsos: [0],
      desde: [''],
      hasta: [''],
    },
    { validators: rangoDeFechas },
  );

  readonly busqueda = signal<Busqueda>(leer(this.ruta.snapshot.queryParamMap));
  /** null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<PreguntaResponse> | null>(null);
  readonly totalBanco = signal<number | null>(null);
  readonly temas = signal<TemaResponse[]>([]);
  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  // Estado de la vista: no son filtros, así que no van ni al formulario ni a la URL
  readonly masFiltrosAbierto = signal(false);
  readonly etiquetasAbierto = signal(false);
  private readonly selectorEtiquetas = viewChild<ElementRef<HTMLElement>>('selectorEtiquetas');

  private readonly recargar = new Subject<void>();

  readonly numAvanzados = computed(() => {
    const f = this.busqueda().filtro;
    return [f.tipo, f.estado, f.minUsos, f.desde || f.hasta].filter(Boolean).length;
  });

  readonly maxUsos = computed(() =>
    Math.max(1, ...(this.pagina()?.content.map((p) => p.vecesUsada) ?? [])),
  );

  readonly textoEtiquetas = computed(() => {
    const [primera, ...resto] = this.busqueda().filtro.etiquetas;
    if (primera === undefined) {
      return 'Todas las etiquetas';
    }
    const nombre = this.nombreEtiqueta(primera);
    return resto.length ? `${nombre} +${resto.length}` : nombre;
  });

  readonly chips = computed<Chip[]>(() => {
    const f = this.busqueda().filtro;
    const c = this.form.controls;
    const chips: Chip[] = [];
    const anadir = (texto: string, quitar: () => void) => chips.push({ texto, quitar });

    if (f.texto) anadir(`Texto: “${f.texto}”`, () => c.texto.setValue(''));
    if (f.tema) {
      const tema = this.temas().find((t) => t.codigo === f.tema);
      anadir(`Tema ${tema?.numero ?? f.tema.replace('TEMA_', '')}`, () => c.tema.setValue(''));
    }
    for (const id of f.etiquetas) {
      anadir(`Etiqueta: ${this.nombreEtiqueta(id)}`, () => this.alternarEtiqueta(id, false));
    }
    if (f.tipo) {
      anadir(f.tipo === 'UNICA' ? 'Tipo: única' : 'Tipo: múltiple', () => c.tipo.setValue(''));
    }
    if (f.estado) {
      anadir(f.estado === 'USADA' ? 'Usadas en algún test' : 'Huérfanas', () =>
        c.estado.setValue(''),
      );
    }
    if (f.minUsos)
      anadir(`Mín. ${f.minUsos} ${f.minUsos === 1 ? 'uso' : 'usos'}`, () => c.minUsos.setValue(0));
    if (f.desde) anadir(`Desde ${fechaCorta(f.desde)}`, () => c.desde.setValue(''));
    if (f.hasta) anadir(`Hasta ${fechaCorta(f.hasta)}`, () => c.hasta.setValue(''));
    return chips;
  });

  constructor() {
    inject(Temas)
      .listar()
      .subscribe({ next: (temas) => this.temas.set(temas), error: (e) => this.avisar(e) });
    inject(Etiquetas)
      .listar()
      .subscribe({ next: (lista) => this.etiquetas.set(lista), error: (e) => this.avisar(e) });
    this.cargarTotal();
    this.masFiltrosAbierto.set(this.numAvanzados() > 0);

    // Formulario -> URL. Solo el texto espera 300 ms; el resto se aplica al momento
    this.form.valueChanges
      .pipe(
        debounce(() =>
          this.form.controls.texto.value.trim() !== this.busqueda().filtro.texto
            ? timer(300)
            : of(null),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.navegar());

    // URL -> API. switchMap cancela la petición anterior si aún no ha respondido
    combineLatest([this.ruta.queryParamMap, this.recargar.pipe(startWith(undefined))])
      .pipe(
        tap(([params]) => this.aplicar(leer(params))),
        switchMap(() => {
          const { filtro, orden, direccion, page, size } = this.busqueda();
          return this.preguntas.buscar(filtro, { page, size, sort: `${orden},${direccion}` }).pipe(
            catchError((err) => {
              this.avisar(err);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((respuesta) => {
        // Página que ya no existe (URL antigua o se borró la última fila): vamos a la última
        if (!respuesta.content.length && respuesta.page > 0 && respuesta.totalPages > 0) {
          this.navegar({ page: respuesta.totalPages - 1 });
          return;
        }
        this.pagina.set(respuesta);
      });
  }

  /** Cambia la URL. Si cambia algo que no sea la página, se vuelve a la primera. */
  navegar(cambios: Partial<Omit<Busqueda, 'filtro'>> = {}): void {
    const actual = this.busqueda();
    const filtro = this.form.valid ? this.filtroDelFormulario() : actual.filtro;
    const nueva: Busqueda = { ...actual, ...cambios, filtro };
    if (
      !sonIguales(filtro, actual.filtro) ||
      (cambios.page === undefined && !sonIguales(nueva, actual))
    ) {
      nueva.page = 0;
    }
    this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: aQuery(nueva),
      replaceUrl: true,
    });
  }

  /** Clic en una cabecera: si ya estaba ordenada por ella, cambia la dirección. */
  ordenarPor(campo: OrdenPregunta): void {
    if (this.busqueda().orden === campo) {
      this.cambiarDireccion();
    } else {
      const direccion = campo === 'tema' || campo === 'enunciado' ? 'asc' : 'desc';
      this.navegar({ orden: campo, direccion });
    }
  }

  cambiarDireccion(): void {
    this.navegar({ direccion: this.busqueda().direccion === 'asc' ? 'desc' : 'asc' });
  }

  alternarEtiqueta(id: number, marcada: boolean): void {
    const otras = this.form.controls.etiquetas.value.filter((e) => e !== id);
    this.form.controls.etiquetas.setValue(marcada ? [...otras, id] : otras);
  }

  sumarUsos(cuanto: number): void {
    const control = this.form.controls.minUsos;
    control.setValue(Math.max(0, control.value + cuanto));
  }

  limpiar(): void {
    this.form.reset();
  }

  cerrarSiEsFuera(evento: Event): void {
    if (!this.selectorEtiquetas()?.nativeElement.contains(evento.target as Node)) {
      this.etiquetasAbierto.set(false);
    }
  }

  borrar(pregunta: PreguntaResponse): void {
    // 1. Preguntamos al admin
    this.confirmar
      .abrir({
        titulo: '¿Eliminar esta pregunta?',
        mensaje: 'Esta acción no se puede deshacer.',
      })
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        // 2. Si ha dicho que sí, llamamos a la API
        this.preguntas.borrar(pregunta.id).subscribe({
          next: () => {
            this.avisos.mostrar('Pregunta eliminada', 'exito');
            this.cargarTotal();
            this.recargar.next();
          },
          // Aquí llega el 409 con el mensaje del back
          error: (err) => this.avisar(err),
        });
      });
  }

  /** Guarda lo que dice la URL y, si no viene del formulario (p. ej. "atrás"), lo copia en él. */
  private aplicar(busqueda: Busqueda): void {
    this.busqueda.set(busqueda);
    if (!sonIguales(this.filtroDelFormulario(), busqueda.filtro)) {
      this.form.setValue(busqueda.filtro, { emitEvent: false });
    }
  }

  private filtroDelFormulario(): Required<PreguntaFiltro> {
    const valor = this.form.getRawValue();
    return { ...valor, texto: valor.texto.trim() };
  }

  private cargarTotal(): void {
    this.preguntas.buscar({}, { size: 1 }).subscribe({
      next: (respuesta) => this.totalBanco.set(respuesta.totalElements),
      error: (err) => this.avisar(err),
    });
  }

  private nombreEtiqueta(id: number): string {
    return this.etiquetas().find((e) => e.id === id)?.nombre ?? `#${id}`;
  }

  private avisar(err: unknown): void {
    this.avisos.mostrar(mensajeDeError(err), 'error');
  }
}
