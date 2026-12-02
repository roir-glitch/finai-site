import { CustomerImportForm } from "@/components/admin/CustomerImportForm";
import { PageTitle } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";

export default async function ImportCustomers() {
  await requireStaff({ admin: true });
  return (
    <>
      <PageTitle
        title="Import customers."
        sub="Give customers of the old WordPress site access here. Upload the WooCommerce orders CSV (an email column and a products/items column). Preview first: products are matched to courses by title, and anything not matched is listed for you to check. Customers sign in with their email; no email is sent."
      />
      <CustomerImportForm />
    </>
  );
}
