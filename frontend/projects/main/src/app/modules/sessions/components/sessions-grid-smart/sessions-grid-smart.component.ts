import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { SessionStore } from '@general/stores/session.store';
import { QueryOptions } from '@shared/models/request.model';
import { SessionsGridComponent } from '../sessions-grid/sessions-grid.component';
import { SessionData } from '@shared/models/session.model';
import { RedirectService } from '@general';
import { RedirectPath } from '@shared/models/redirect.model';
import {
  AllSizeGridItemConfigs,
  GridItemSizeConfig,
} from '../../../../models/grid.model';
import {
  DisplayOrder,
  DisplayOrderPlacement,
} from '@shared/models/display-order.model';

@Component({
  selector: 'app-sessions-grid-smart',
  imports: [SessionsGridComponent],
  templateUrl: './sessions-grid-smart.component.html',
  styleUrl: './sessions-grid-smart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionsGridSmartComponent implements OnInit {
  private readonly sessionStore = inject(SessionStore);
  private readonly redirectService = inject(RedirectService);

  readonly showControls = input<boolean>(true);
  readonly reorderingEnabled = input<boolean>(false);
  readonly availableSizes = input<GridItemSizeConfig[]>(AllSizeGridItemConfigs);
  readonly initialSizeIndex = input<number>(0);

  readonly sessions = signal<SessionData[]>([]);
  readonly sessionsLoading = this.sessionStore.loading;
  readonly sessionImages = this.sessionStore.sessionImages;
  readonly orderMap = this.sessionStore.latestOrderMap;
  readonly searchFilter = signal<string>('');
  readonly hasActiveSearchOrFilter = computed(() =>
    Boolean(this.searchFilter().trim())
  );
  readonly effectiveReorderingEnabled = computed(
    () => this.reorderingEnabled() && !this.hasActiveSearchOrFilter()
  );
  readonly currentSizeIndex = signal<number>(0);
  readonly currentQuery = computed<QueryOptions>(() => {
    return {
      search: this.searchFilter(),
    };
  });
  readonly sizeConfig = computed<GridItemSizeConfig>(() => {
    const sizes = this.availableSizes();
    const index = this.currentSizeIndex();
    return sizes[index] ?? sizes[0];
  });

  constructor() {
    effect(() => {
      this.currentSizeIndex.set(this.initialSizeIndex());
    });
    effect(() => {
      const orderMap = this.orderMap();
      this.sessions.set(
        [...this.sessionStore.entities()].sort((a, b) =>
          this.sortSessionsByDisplayOrder(orderMap, a, b)
        )
      );
    });
  }

  ngOnInit() {
    this.sessionStore.load(this.currentQuery);
  }

  handleSizeChange(newIndex: number) {
    const maxIndex = this.availableSizes().length - 1;
    if (newIndex < 0 || newIndex > maxIndex) {
      return;
    }
    this.currentSizeIndex.set(newIndex);
  }

  navigateToDetail(session: SessionData): void {
    this.redirectService.triggerRedirect({
      path: RedirectPath.SESSIONS,
      params: { sessionId: session.id },
    });
  }

  protected reorderSession(event: CdkDragDrop<SessionData[]>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }
    const sessions = this.sessions();
    const item = sessions[event.previousIndex];
    const anchor = sessions[event.currentIndex];
    if (!item || !anchor) {
      return;
    }

    this.sessions.update((current) => {
      const updated = [...current];
      moveItemInArray(updated, event.previousIndex, event.currentIndex);
      return updated;
    });

    this.sessionStore.changeRelativeOrder({
      entityId: item.id,
      anchorEntityId: anchor.id,
      placement:
        event.currentIndex > event.previousIndex
          ? DisplayOrderPlacement.AFTER
          : DisplayOrderPlacement.BEFORE,
    });
  }

  private sortSessionsByDisplayOrder(
    orderMap: Map<string, DisplayOrder>,
    a: SessionData,
    b: SessionData
  ): number {
    const orderA =
      orderMap.get(a.id)?.order ?? a.order ?? Number.MAX_SAFE_INTEGER;
    const orderB =
      orderMap.get(b.id)?.order ?? b.order ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB;
  }
}
