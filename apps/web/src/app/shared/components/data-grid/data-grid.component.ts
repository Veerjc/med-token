import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  CellClickedEvent,
  ColDef,
  GridOptions,
  ModuleRegistry,
  RowSelectionOptions,
  SelectionChangedEvent,
  themeQuartz,
} from 'ag-grid-community';
import { ThemeService } from '@medical-proj/shared-ui';

ModuleRegistry.registerModules([AllCommunityModule]);

@Component({
  selector: 'med-data-grid',
  standalone: true,
  imports: [CommonModule, AgGridAngular],
  template: `
    <ag-grid-angular
      class="med-ag-grid"
      [theme]="gridTheme()"
      [rowData]="rowData()"
      [columnDefs]="columnDefs()"
      [defaultColDef]="defaultColDef"
      [quickFilterText]="quickFilterText()"
      [rowSelection]="rowSelectionConfig()"
      [pagination]="pagination()"
      [paginationPageSize]="paginationPageSize()"
      [domLayout]="domLayout()"
      [suppressCellFocus]="true"
      (selectionChanged)="onSelectionChanged($event)"
      (cellClicked)="cellClicked.emit($event)"
    />
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .med-ag-grid {
        width: 100%;
        min-height: 220px;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedDataGridComponent {
  private readonly themeService = inject(ThemeService);

  readonly rowData = input.required<unknown[]>();
  readonly columnDefs = input.required<ColDef[]>();
  readonly quickFilterText = input<string>('');
  readonly multiSelect = input<boolean>(false);
  readonly pagination = input<boolean>(true);
  readonly paginationPageSize = input<number>(15);
  readonly domLayout = input<GridOptions['domLayout']>('autoHeight');

  readonly selectionChanged = output<unknown[]>();
  readonly cellClicked = output<CellClickedEvent>();

  readonly defaultColDef: ColDef = {
    sortable: true,
    filter: true,
    resizable: true,
    flex: 1,
    minWidth: 110,
  };

  readonly rowSelectionConfig = computed<RowSelectionOptions | undefined>(() =>
    this.multiSelect() ? { mode: 'multiRow', checkboxes: true, headerCheckbox: true } : undefined,
  );

  readonly gridTheme = computed(() => {
    const isDark = this.themeService.activeMode() === 'dark';
    return themeQuartz.withParams({
      backgroundColor: isDark ? '#151d2a' : '#ffffff',
      headerBackgroundColor: isDark ? '#1e293b' : '#f8fafc',
      foregroundColor: isDark ? '#f8fafc' : '#0f172a',
      borderColor: isDark ? '#334155' : '#e2e8f0',
      accentColor: isDark ? '#14b8a6' : '#0d9488',
      rowHoverColor: isDark ? 'rgba(20, 184, 166, 0.12)' : '#f0fdfa',
      selectedRowBackgroundColor: isDark ? 'rgba(20, 184, 166, 0.18)' : '#ccfbf1',
      fontFamily: 'inherit',
      fontSize: 13,
      headerFontSize: 12,
      headerFontWeight: 700,
      wrapperBorderRadius: 12,
    });
  });

  onSelectionChanged(event: SelectionChangedEvent): void {
    this.selectionChanged.emit(event.api.getSelectedRows());
  }
}
