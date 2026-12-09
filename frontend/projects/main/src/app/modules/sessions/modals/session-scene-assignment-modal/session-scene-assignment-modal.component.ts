import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Scene } from '@shared/models/scene.model';
import { SessionData } from '@shared/models/session.model';
import { OrderedSelectionPickerComponent } from '../../../../components/ordered-selection-picker/ordered-selection-picker.component';
import {
  GridItemSizeConfig,
  MediumSizeGridItemConfig,
  SmallSizeGridItemConfig,
} from '../../../../models/grid.model';
import { SessionSceneService } from '../../../../services/session-scene.service';
import { ScenesGridSmartComponent } from '../../../scenes/components/scenes-grid-smart/scenes-grid-smart.component';

@Component({
  selector: 'app-session-scene-assignment-modal',
  imports: [
    MatButton,
    OrderedSelectionPickerComponent,
    ScenesGridSmartComponent,
  ],
  templateUrl: './session-scene-assignment-modal.component.html',
  styleUrl: './session-scene-assignment-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionSceneAssignmentModalComponent {
  private readonly sessionSceneService = inject(SessionSceneService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef: MatDialogRef<
    SessionSceneAssignmentModalComponent,
    SessionSceneAssignmentResult
  > = inject(MatDialogRef);
  private readonly data: SessionSceneAssignmentData = inject(MAT_DIALOG_DATA);

  readonly session: SessionData = this.data.session;
  readonly currentSelection = signal<Scene[]>([]);
  readonly availableSceneSizes: GridItemSizeConfig[] = [
    SmallSizeGridItemConfig,
    MediumSizeGridItemConfig,
  ];

  constructor() {
    if (this.session) {
      this.sessionSceneService
        .getAssignedScenesForSession(this.session)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((scenes) => {
          this.currentSelection.set(scenes);
        });
    }
  }

  save(): void {
    this.dialogRef.close(this.currentSelection());
  }

  cancel(): void {
    this.dialogRef.close();
  }
}

export type SessionSceneAssignmentData = {
  session: SessionData;
};

export type SessionSceneAssignmentResult = Scene[];
