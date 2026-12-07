export type Office = {
  id: string;
  officeCode: string;
  officeName: string;
  description?: string;
  category: string;
  organizationUnitId: string;
  createdAt: string;
  users?: OfficeUserAssignment[];
  isAllowedTransactionsPage?: boolean;
};

export type OfficeUserAssignment = {
  id: string;
  officeId: string;
  userId: string;
  designation?: string | null;
  isOfficeAdmin: boolean;
  isOfficeHead: boolean;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    employeeId?: string | null;
  };
};
