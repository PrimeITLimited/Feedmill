'use client';

export default function DashboardCustomerInfoContent({ modal }) {
  return ((
            <div className="space-y-3 text-sm">
              <p>
                <strong>Name:</strong> {modal.item.customer || '—'}
              </p>
              <p>
                <strong>Customer ID:</strong> {modal.item.customer_code || '—'}
              </p>
              <p>
                <strong>Email:</strong> {modal.item.customer_email || '—'}
              </p>
              <p>
                <strong>Phone:</strong> {modal.item.customer_phone || '—'}
              </p>
              <p>
                <strong>Address:</strong> {modal.item.customer_address || '—'}
              </p>
              <p>
                <strong>Status:</strong> {modal.item.customer_status || '—'}
              </p>
            </div>
          ));
}
