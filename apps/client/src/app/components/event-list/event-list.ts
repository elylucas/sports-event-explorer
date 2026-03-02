import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MergedEvent } from '@sports-event-explorer/shared-models';
import { EventCardComponent } from '../event-card/event-card';

@Component({
  selector: 'app-event-list',
  templateUrl: './event-list.html',
  styleUrl: './event-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EventCardComponent],
})
export class EventListComponent {
  readonly events = input<MergedEvent[]>([]);
  readonly loading = input<boolean>(false);
}
