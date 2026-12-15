'use client';
import { useContext, useId, cloneElement, Children, isValidElement } from 'react';
import { createPortal } from 'react-dom';
import { ModalFooterContext } from './Modal';
export const modalInput = 'block w-full min-w-0 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50';
export const modalPrimary = 'btn-primary';
export function FormSection({title,description,children}) {return <section className="min-w-0 space-y-5 rounded-card border border-border bg-surface p-5 sm:p-6"><div><h4 className="font-display text-lg font-semibold tracking-tight">{title}</h4>{description&&<p className="mt-1 text-sm text-secondary">{description}</p>}</div>{children}</section>;}
export function FormActions({children,formId}) {const footer=useContext(ModalFooterContext);const actions=<div className="flex flex-nowrap items-center gap-2 overflow-x-auto min-w-0 max-w-full [&>*:first-child]:ml-auto">{Children.map(children,child=>isValidElement(child)&&formId?cloneElement(child,{form:formId,type:child.props.type||'submit'}):child)}</div>;return footer?createPortal(actions,footer):actions;}
export function useModalFormId(){return useId();}
export function FormMetrics({items}) {return <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">{items.map(([label,value])=><div key={label} className="min-w-0 rounded-xl bg-canvas p-4 sm:p-5"><dt className="text-xs text-secondary">{label}</dt><dd className="mt-2 text-xl sm:text-2xl font-semibold break-words tabular-nums">{value}</dd></div>)}</dl>;}
