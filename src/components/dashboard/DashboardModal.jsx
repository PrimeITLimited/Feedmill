'use client';
import { useState } from 'react';

import { ProductDetails, ProductForm, QuantityForm, UserForm } from '../forms/Forms';
import { Modal } from '../ui/UI';

import DashboardDueListContent from './DashboardDueListContent';
import DashboardCustomerInfoContent from './DashboardCustomerInfoContent';
import ModeratorDetails from './ModeratorDetails';
import DashboardUserDetailsContent from './DashboardUserDetailsContent';
import DashboardOrderDetailsContent from './DashboardOrderDetailsContent';
import DashboardOrderPaymentContent from './DashboardOrderPaymentContent';
import DashboardConfirmContent from './DashboardConfirmContent';

export default function DashboardModal({ admin, busy, data, done, dueOrders, error, modal, perform, setModal }) {
  const [footer, setFooter] = useState(null);
  return (<Modal
          footerRef={modal.type === 'orderDetails' ? setFooter : undefined}
          title={
            {
              userForm: modal.item ? 'Edit user' : 'Add new user',
              productForm: modal.item ? 'Edit product' : 'Add new product',
              productDetails: 'Product details',
              payment: 'Record payment',
              customerPayment: 'Record payment',
              orderPayment: `Record payment · ${modal.item?.order_code || modal.item?.id}`,
              orderDetails: modal.item?.order_code || 'Order reference unavailable',
              quantity: 'Edit order quantity',
              confirm: 'Confirm action',
              dueList: 'Outstanding balances',
              moderatorDetails: 'Moderator details',
              userDetails: `Customer ${modal.item?.dealer_code || modal.item?.mill_code || ''}`,
              customerInfo: 'Customer details',
            }[modal.type]
          }
          onClose={() => setModal(modal.type === 'orderPayment' ? modal.back || null : null)}
          wide={['productForm', 'orderDetails'].includes(modal.type)}
          orderOverview={modal.type === 'orderDetails'}
          customerOverview={['userDetails','moderatorDetails'].includes(modal.type)}
        >
          {modal.type === 'dueList' && <DashboardDueListContent dueOrders={dueOrders} setModal={setModal} />}
          {modal.type === 'customerInfo' && <DashboardCustomerInfoContent modal={modal} />}
          {modal.type === 'moderatorDetails' && <ModeratorDetails id={modal.item.id}/>}
          {modal.type === 'userDetails' &&
            <DashboardUserDetailsContent onNavigate={()=>setModal(null)} data={data} modal={modal} />}
          {modal.type === 'userForm' && (
            <UserForm item={modal.item} onDone={done} />
          )}
          {modal.type === 'productForm' && (
            <ProductForm item={modal.item} onDone={done} />
          )}
          {modal.type === 'productDetails' && (
            <ProductDetails
              product={modal.item}
              userId={data.user.id}
              admin={admin}
              onDone={done}
              onEdit={() => setModal({ type: 'productForm', item: modal.item })}
            />
          )}
          {modal.type === 'orderPayment' && <DashboardOrderPaymentContent key={modal.item.id} orderId={modal.item.id} customer={!admin} onDone={done} />}
          {modal.type === 'customerPayment' && !admin && <DashboardOrderPaymentContent customer onDone={()=>{setModal(null);window.location.reload();}} />}
          {modal.type === 'payment' && (
            <DashboardOrderPaymentContent key={modal.item.id} orderId={modal.item.id} customer={!admin} onDone={done} />
          )}
          {modal.type === 'quantity' && (
            <QuantityForm order={modal.order} item={modal.item} onDone={done} />
          )}
          {modal.type === 'orderDetails' && <DashboardOrderDetailsContent admin={admin} busy={busy} perform={perform} modal={modal} setModal={setModal} footer={footer} />}
          {modal.type === 'confirm' && <DashboardConfirmContent busy={busy} modal={modal} perform={perform} setModal={setModal} />}
          {error && (
            <p role="alert" className="text-xs text-danger mt-3">
              {error}
            </p>
          )}
        </Modal>);
}
