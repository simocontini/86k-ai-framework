/** A note identified by the combination of its tenant and ID. */
export interface Note {
  readonly id: string;
  readonly tenantId: string;
  readonly title: string;
}
