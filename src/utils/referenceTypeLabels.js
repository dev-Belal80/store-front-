export const getReferenceTypeLabel = (referenceType, { context = 'general' } = {}) => {
  const type = String(referenceType || '').toLowerCase().trim();
  if (!type) return '—';

  // Returns (must be checked before generic sales/purchase/invoice matches)
  if (type === 'sales_return' || (type.includes('sales') && type.includes('return'))) {
    return type.includes('cancel') ? 'إلغاء مرتجع بيع' : 'مرتجع بيع';
  }
  if (type === 'purchase_return' || (type.includes('purchase') && type.includes('return'))) {
    return type.includes('cancel') ? 'إلغاء مرتجع شراء' : 'مرتجع شراء';
  }
  if (type.includes('return')) {
    return context === 'supplier' ? 'مرتجع شراء' : context === 'customer' ? 'مرتجع بيع' : 'مرتجع';
  }

  // Payments / Receipts (must be checked before generic invoice matches)
  if (type.includes('sales') && type.includes('payment')) return 'سداد فاتورة بيع';
  if (type.includes('purchase') && type.includes('payment')) return 'سداد فاتورة شراء';
  if (type.includes('customer_payment') || (type.includes('customer') && type.includes('payment'))) {
    return context === 'cash' ? 'تحصيل من عميل' : 'سداد';
  }
  if (type.includes('supplier_payment') || (type.includes('supplier') && type.includes('payment'))) {
    return context === 'cash' ? 'دفع لمورد' : 'سداد';
  }
  if (type.includes('payment') || type.includes('receipt')) return 'سداد';

  // Cancellations / Reversals
  if (type.includes('cancel') && type.includes('sales')) return 'إلغاء فاتورة بيع';
  if (type.includes('cancel') && type.includes('purchase')) return 'إلغاء فاتورة شراء';
  if (type.includes('cancel')) return 'إلغاء';

  // Invoices
  if (type.includes('sales') && type.includes('invoice')) return 'فاتورة بيع';
  if (type.includes('purchase') && type.includes('invoice')) return 'فاتورة شراء';
  if (type.includes('invoice')) return 'فاتورة';

  // Cash manual entries
  if (type === 'manual_expense' || type === 'cash_expense') return 'مصروف نقدي';
  if (type === 'manual_deposit' || type === 'cash_deposit') return 'إيداع نقدي';
  if (type === 'manual_cash') return 'حركة نقدية يدوية';
  if (type === 'withdrawal') return 'سحب نقدي';
  if (type === 'deposit') return 'إيداع نقدي';

  // Accounting entries
  if (type.includes('credit') && type.includes('note')) return 'إشعار دائن';
  if (type.includes('debit') && type.includes('note')) return 'إشعار مدين';
  if (type.includes('journal')) return 'قيد يومية';
  if (type.includes('opening') || type.includes('initial')) return 'رصيد افتتاحي';
  if (type.includes('adjustment')) return 'تسوية حساب';
  if (type.includes('discount')) return 'خصم';
  if (type.includes('refund')) return 'استرداد مبلغ';
  if (type.includes('manufacturing')) return 'تصنيع';

  return referenceType;
};

export const isSalesReturnType = (referenceType) => {
  const type = String(referenceType || '').toLowerCase();
  return type.includes('sales') && type.includes('return');
};

export const isPurchaseReturnType = (referenceType) => {
  const type = String(referenceType || '').toLowerCase();
  return type.includes('purchase') && type.includes('return');
};
