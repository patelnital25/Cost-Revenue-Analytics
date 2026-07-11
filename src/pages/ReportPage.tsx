import { useParams, Navigate } from 'react-router-dom';
import { REPORTS } from '../reports/registry';
import { REPORT_COMPONENTS } from '../reports';

export default function ReportPage() {
  const { reportId } = useParams();
  const meta = REPORTS.find((r) => r.path === reportId);
  const Comp = reportId ? REPORT_COMPONENTS[reportId] : undefined;
  if (!meta || !Comp) return <Navigate to="/" replace />;
  return <Comp />;
}
