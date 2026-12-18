export const requestStatuses = [
  "new",
  "in_progress",
  "waiting_feedback",
  "revision",
  "done",
  "cancelled",
] as const;

export type RequestStatus = (typeof requestStatuses)[number];

export const requestPriorities = ["low", "medium", "high", "urgent"] as const;
export type RequestPriority = (typeof requestPriorities)[number];

export type Request = {
  id: string;
  requestCode: string;
  notionId: string;
  title: string;
  teamId: string;
  categoryId: string;
  /** Branches named by this request (many-to-many); empty when none. */
  branchIds: string[];
  /** PICs (the people who asked) for this request, by Notion ID match; empty when none. */
  picIds: string[];
  requesterId: string;
  designerId?: string;
  requestDate: string;
  deadline: string;
  completedDate?: string;
  priority: RequestPriority;
  status: RequestStatus;
  estimatedHours: number;
  actualHours?: number;
  outputCount: number;
  description?: string;
  figmaUrl?: string;
  driveUrl?: string;
  /** True when hidden from the app views; the row still exists and is managed in Master data. */
  hidden?: boolean;
};
