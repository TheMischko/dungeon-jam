export class MainSelectors {
  static readonly PAGE_TITLE = '.page-container h1';
  static readonly CONFIRMATION_CONFIRM_BUTTON =
    'app-confirmation-dialog .footer button';
  static readonly MENU_EDIT_ITEM =
    'div.cdk-overlay-container button[mat-menu-item]:has-text("Edit")';
  static readonly MENU_DELETE_ITEM =
    'div.cdk-overlay-container button[mat-menu-item]:has-text("Delete")';
}
