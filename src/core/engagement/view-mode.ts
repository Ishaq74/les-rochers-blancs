// Shared names for the view modes exposed by the presentation module.
export type ViewMode =
  | 'grid'
  | 'horizontal'
  | 'list'
  | 'table'
  | 'reader'
  | 'standard';

export interface ViewOption {
  value: string;
  label: string;
  icon: string;
}
