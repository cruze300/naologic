export interface DocumentBase<TData> {
  docId: string;
  docType: string;
  data: TData;
}

export interface WorkCenterData {
  name: string;
}

export type WorkOrderStatus = 'open' | 'in-progress' | 'complete' | 'blocked';

export interface WorkOrderData {
  name: string;
  workCenterId: string;
  status: WorkOrderStatus;
  startDate: string;
  endDate: string;
}

export type WorkCenterDocument = DocumentBase<WorkCenterData> & {
  docType: 'workCenter';
};

export type WorkOrderDocument = DocumentBase<WorkOrderData> & {
  docType: 'workOrder';
};

export interface WorkOrdersPayload {
  workCenters: WorkCenterDocument[];
  workOrders: WorkOrderDocument[];
}
