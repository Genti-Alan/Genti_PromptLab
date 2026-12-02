import { DecimalPipe } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { AccordionModule } from 'primeng/accordion';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SliderModule } from 'primeng/slider';
import { TabsModule } from 'primeng/tabs';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TooltipModule } from 'primeng/tooltip';
import {
  Chat,
  Evaluation,
  GOAL_MAX,
  NAME_MAX,
  OutputFormat,
  OutputLength,
  ReasoningMode,
  TONES,
} from '../../core/models/chat.model';
import { buildSystemInstruction } from '../../core/prompt/prompt-builder';
import { InfoHintComponent } from '../shared/info-hint.component';
import { CredentialsService } from '../../core/state/credentials.service';
import { ConfigIssue, SELF_CONSISTENCY_MIN_TEMP, validateConfig } from '../../core/validation/compat-rules';

/**
 * Formulario completo de configuración de una charla. Edita el objeto `chat`
 * recibido "in place" (el padre decide cuándo guardar).
 */
@Component({
  selector: 'app-chat-config-form',
  imports: [
    DecimalPipe,
    FormsModule,
    TabsModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    SelectModule,
    MultiSelectModule,
    SelectButtonModule,
    SliderModule,
    ToggleSwitchModule,
    CheckboxModule,
    ButtonModule,
    MessageModule,
    AccordionModule,
    TooltipModule,
    InfoHintComponent,
  ],
  templateUrl: './chat-config-form.component.html',
  styleUrl: './chat-config-form.component.scss',
})
export class ChatConfigFormComponent {
  readonly chat = input.required<Chat>();
  /** Se emite en cada cambio para que el padre sepa que hay modificaciones. */
  readonly changed = output<void>();

  protected readonly credentials = inject(CredentialsService);
  private readonly toast = inject(MessageService);

  protected readonly NAME_MAX = NAME_MAX;
  protected readonly GOAL_MAX = GOAL_MAX;
  protected readonly tones = TONES.map((t) => ({ label: t, value: t }));

  protected readonly evaluationOptions: { label: string; value: Evaluation; icon: string }[] = [
    { label: 'OK', value: 'OK', icon: 'pi pi-check-circle' },
    { label: 'A veces', value: 'SOMETIMES_OK', icon: 'pi pi-exclamation-circle' },
    { label: 'No OK', value: 'NOT_OK', icon: 'pi pi-times-circle' },
  ];

  protected readonly reasoningOptions: { label: string; value: ReasoningMode; hint: string }[] = [
    { label: 'Estándar', value: 'STANDARD', hint: 'Respuesta directa.' },
    { label: 'Paso a paso (CoT)', value: 'COT', hint: 'El modelo razona paso a paso antes de la respuesta final.' },
    {
      label: 'Step-Back Prompting',
      value: 'STEP_BACK',
      hint: '2 llamadas: primero principios generales del tema, luego la tarea usando esos principios como contexto.',
    },
    {
      label: 'Self-Consistency',
      value: 'SELF_CONSISTENCY',
      hint: 'Envía el mismo prompt N veces con temperatura alta y muestra la respuesta más consistente.',
    },
  ];

  protected readonly formatOptions: { label: string; value: OutputFormat }[] = [
    { label: 'Texto plano', value: 'PLAIN' },
    { label: 'Markdown', value: 'MARKDOWN' },
    { label: 'XML', value: 'XML' },
    { label: 'JSON', value: 'JSON' },
  ];

  protected lengthOptions(): { label: string; value: OutputLength; disabled: boolean }[] {
    const cot = this.chat().config.output.reasoningMode === 'COT';
    return [
      { label: 'Formato tweet', value: 'TWEET', disabled: cot },
      { label: '1 párrafo', value: 'ONE_PARAGRAPH', disabled: false },
      { label: '3 párrafos', value: 'THREE_PARAGRAPHS', disabled: false },
      { label: 'Sin límite', value: 'UNLIMITED', disabled: false },
    ];
  }

  protected modelOptions(): { label: string; value: string }[] {
    const list = this.credentials.models().map((m) => ({ label: m.id, value: m.id }));
    const current = this.chat().config.sampling.model;
    if (current && !list.some((m) => m.value === current)) list.unshift({ label: current, value: current });
    return list;
  }

  protected issues(): ConfigIssue[] {
    return validateConfig(this.chat().config);
  }

  protected systemPreview(): string {
    return buildSystemInstruction(this.chat().config) || '(vacío: completá los campos de Ingeniería de Prompt)';
  }

  protected reasoningHint(): string {
    return this.reasoningOptions.find((o) => o.value === this.chat().config.output.reasoningMode)?.hint ?? '';
  }

  protected touch(): void {
    this.changed.emit();
  }

  /** Reglas 1, 2 y 4 aplicadas automáticamente al elegir el modo. */
  protected onReasoningChange(mode: ReasoningMode): void {
    const c = this.chat().config;
    if (mode === 'COT') {
      const notes: string[] = [];
      if (c.sampling.temperature !== 0) {
        c.sampling.temperature = 0;
        notes.push('Temperatura fijada en 0.0');
      }
      if (c.output.length === 'TWEET') {
        c.output.length = 'ONE_PARAGRAPH';
        notes.push('Longitud cambiada a 1 párrafo');
      }
      if (notes.length) this.toast.add({ severity: 'info', summary: 'Paso a paso (CoT)', detail: notes.join('. ') + '.' });
    }
    if (mode === 'SELF_CONSISTENCY' && c.sampling.temperature < SELF_CONSISTENCY_MIN_TEMP) {
      c.sampling.temperature = SELF_CONSISTENCY_MIN_TEMP;
      this.toast.add({
        severity: 'info',
        summary: 'Self-Consistency',
        detail: `Temperatura subida a ${SELF_CONSISTENCY_MIN_TEMP} para obtener respuestas variadas.`,
      });
    }
    this.touch();
  }

  protected applyFix(issue: ConfigIssue): void {
    issue.fix?.apply(this.chat().config);
    this.touch();
  }

  protected addExample(): void {
    this.chat().config.prompt.fewShot.push({ input: '', output: '' });
    this.touch();
  }
  protected removeExample(i: number): void {
    this.chat().config.prompt.fewShot.splice(i, 1);
    this.touch();
  }
  protected addVariable(): void {
    this.chat().config.prompt.variables.push({ key: '', value: '' });
    this.touch();
  }
  protected removeVariable(i: number): void {
    this.chat().config.prompt.variables.splice(i, 1);
    this.touch();
  }

  protected severity(level: ConfigIssue['level']): 'error' | 'warn' | 'info' {
    return level === 'warning' ? 'warn' : level;
  }
}
