import ReportSection from "./ReportSection.jsx";
import { funnelTable } from "./acquisitionColumns.js";

export default function ProductPagesSection(props) {
  return <ReportSection {...props} section="product-pages" tables={[funnelTable("Product Page", "productPage", "No product page data")]} />;
}
