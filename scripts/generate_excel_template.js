const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// Initialize workbook
const workbook = XLSX.utils.book_new();

// 1. Instructions Sheet
const instructionsData = [
  ['دليل وتعليمات تعبئة قالب استيراد البيانات'],
  [''],
  ['القاعدة العامة:', 'هذا الملف مخصص لتعبئة كافة بيانات النظام تمهيداً لاستيرادها المباشر في قاعدة البيانات.'],
  ['الأكواد المرجعية:', 'الجداول مرتبطة ببعضها عبر "أكواد مرجعية مؤقتة" مثل (SUP-001, CUST-001, SKU-001, INV-001).'],
  ['', 'السكربت البرمجي سيقوم تلقائياً بمطابقة هذه الأكواد وتحويلها إلى IDs النظام الحقيقية.'],
  ['تنسيق التواريخ:', 'يجب كتابة التواريخ دائماً بصيغة: YYYY-MM-DD (مثال: 2024-05-15).'],
  ['الحقول الإجبارية:', 'الحقول التي ينص عليها أنها (إجبارية) لا يجوز تركها فارغة حتى لا يفشل استيراد السطر.'],
  ['الأرقام العشرية:', 'يجب كتابة الأرقام باللغة الإنجليزية (1, 2, 3...) وبدون فواصل آلاف أو رموز عملات.'],
  [''],
  ['ترتيب الاعتماديات بين الشيتات:'],
  ['1', '01_التصنيفات', 'يتم استيرادها أولاً لأن المنتجات تعتمد عليها.'],
  ['2', '02_الموردين', 'يتم استيرادهم لربط فواتير الشراء ومدفوعات الموردين.'],
  ['3', '03_العملاء', 'يتم استيرادهم لربط فواتير المبيعات وتحصيلات العملاء.'],
  ['4', '04_المنتجات', 'تعتمد على اسم التصنيف الموجود في شيت التصنيفات.'],
  ['5', '05_الأصناف_والمخزون', 'تعتمد على كود المنتج في شيت المنتجات.'],
  ['6', '06_فواتير_المشتريات', 'تعتمد على كود المورد.'],
  ['7', '07_بنود_المشتريات', 'تعتمد على رقم فاتورة المشتريات وكود الصنف.'],
  ['8', '08_فواتير_المبيعات', 'تعتمد على كود العميل.'],
  ['9', '09_بنود_المبيعات', 'تعتمد على رقم فاتورة المبيعات وكود الصنف.'],
  ['10', '10_تحصيلات_العملاء', 'تعتمد على كود العميل (ورقم الفاتورة اختياري).'],
  ['11', '11_مدفوعات_الموردين', 'تعتمد على كود المورد (ورقم الفاتورة اختياري).'],
  ['12', '12_حركات_الخزينة', 'حركات الإيداع والمصروفات النثرية العامة.'],
  [''],
  ['ملاحظة هامة:', 'يمكنك مسح صفوف الأمثلة التوضيحية واستبدالها ببياناتك الفعلية.']
];
const wsInstructions = XLSX.utils.aoa_to_sheet(instructionsData);
wsInstructions['!cols'] = [{ wch: 25 }, { wch: 70 }];
XLSX.utils.book_append_sheet(workbook, wsInstructions, '00_التعليمات');

// 2. Categories Sheet
const categoriesData = [
  ['اسم_التصنيف (إجباري)'],
  ['مواد غذائية'],
  ['مشروبات وعصائر'],
  ['منظفات ومنتجات ورقية'],
  ['مواد تغليف وخامات']
];
const wsCategories = XLSX.utils.aoa_to_sheet(categoriesData);
wsCategories['!cols'] = [{ wch: 35 }];
XLSX.utils.book_append_sheet(workbook, wsCategories, '01_التصنيفات');

// 3. Suppliers Sheet
const suppliersData = [
  ['كود_المورد (إجباري - فريد)', 'اسم_المورد (إجباري)', 'الهاتف', 'العنوان', 'ملاحظات', 'الرصيد_الافتتاحي_دائن_له'],
  ['SUP-001', 'شركة الأهرام للتوزيع', '01012345678', 'القاهرة - العبور', 'مورد رئيسي للبضائع الغذائية', 0],
  ['SUP-002', 'مؤسسة النور لمواد التعبئة', '01123456789', 'الجيزة - 6 أكتوبر', 'مورد كراتين وأكياس', 2500],
  ['SUP-003', 'مصنع الدلتا للمنظفات', '01234567890', 'طنطا', '', 0]
];
const wsSuppliers = XLSX.utils.aoa_to_sheet(suppliersData);
wsSuppliers['!cols'] = [{ wch: 25 }, { wch: 30 }, { wch: 18 }, { wch: 25 }, { wch: 30 }, { wch: 25 }];
XLSX.utils.book_append_sheet(workbook, wsSuppliers, '02_الموردين');

// 4. Customers Sheet
const customersData = [
  ['كود_العميل (إجباري - فريد)', 'اسم_العميل (إجباري)', 'الهاتف', 'العنوان', 'ملاحظات', 'الرصيد_الافتتاحي_مدين_عليه'],
  ['CUST-001', 'سوبر ماركت البركة', '01099887766', 'المعادي - شارع 9', 'عميل جملة', 1500],
  ['CUST-002', 'محلات السلام التجارية', '01155443322', 'مدينة نصر - الحي السابع', 'سداد أسبوعي', 0],
  ['CUST-003', 'عميل نقدي عام', '', '', 'حساب المبيعات النقدية المباشرة', 0]
];
const wsCustomers = XLSX.utils.aoa_to_sheet(customersData);
wsCustomers['!cols'] = [{ wch: 25 }, { wch: 30 }, { wch: 18 }, { wch: 25 }, { wch: 30 }, { wch: 25 }];
XLSX.utils.book_append_sheet(workbook, wsCustomers, '03_العملاء');

// 5. Products Sheet
const productsData = [
  ['كود_المنتج (إجباري - فريد)', 'اسم_المنتج (إجباري)', 'اسم_التصنيف (إجباري)', 'نوع_المنتج (finished_product / raw_material / supply)'],
  ['PROD-001', 'جبنة فيتا طبيعي', 'مواد غذائية', 'finished_product'],
  ['PROD-002', 'عصير برتقال طبيعي 1 لتر', 'مشروبات وعصائر', 'finished_product'],
  ['PROD-003', 'كرتونة شحن وتغليف مقاس 40', 'مواد تغليف وخامات', 'supply'],
  ['PROD-004', 'مسحوق مركز خام أبيض', 'منظفات ومنتجات ورقية', 'raw_material']
];
const wsProducts = XLSX.utils.aoa_to_sheet(productsData);
wsProducts['!cols'] = [{ wch: 25 }, { wch: 30 }, { wch: 25 }, { wch: 45 }];
XLSX.utils.book_append_sheet(workbook, wsProducts, '04_المنتجات');

// 6. Product Variants Sheet
const variantsData = [
  [
    'كود_الصنف (إجباري - فريد)',
    'كود_المنتج (إجباري)',
    'اسم_الحجم_أو_الوصف (إجباري)',
    'سعر_الشراء',
    'سعر_البيع',
    'وحدة_المخزون',
    'معامل_التحويل',
    'حد_تنبيه_المخزون',
    'المخزون_الافتتاحي'
  ],
  ['SKU-001', 'PROD-001', 'علبة 500 جرام', 35, 45, 'قطعة', 1, 10, 100],
  ['SKU-002', 'PROD-001', 'كرتونة 12 علبة', 400, 520, 'كرتونة', 12, 5, 20],
  ['SKU-003', 'PROD-002', 'زجاجة 1 لتر', 22, 30, 'زجاجة', 1, 15, 80],
  ['SKU-004', 'PROD-003', 'حزمة 25 كرتونة', 150, 180, 'حزمة', 25, 5, 10],
  ['SKU-005', 'PROD-004', 'شيكارة 25 كجم', 550, 700, 'شيكارة', 25, 2, 5]
];
const wsVariants = XLSX.utils.aoa_to_sheet(variantsData);
wsVariants['!cols'] = [
  { wch: 25 },
  { wch: 22 },
  { wch: 25 },
  { wch: 15 },
  { wch: 15 },
  { wch: 15 },
  { wch: 15 },
  { wch: 18 },
  { wch: 20 }
];
XLSX.utils.book_append_sheet(workbook, wsVariants, '05_الأصناف_والمخزون');

// 7. Purchase Invoices Sheet
const purchaseInvoicesData = [
  ['رقم_الفاتورة (إجباري - فريد)', 'كود_المورد (إجباري)', 'تاريخ_الفاتورة (YYYY-MM-DD)', 'المبلغ_المدفوع', 'ملاحظات'],
  ['PUR-2024-001', 'SUP-001', '2024-05-01', 5000, 'فاتورة بضاعة أول المدة'],
  ['PUR-2024-002', 'SUP-002', '2024-05-05', 0, 'شراء مواد تعبئة بالآجل']
];
const wsPurchaseInvoices = XLSX.utils.aoa_to_sheet(purchaseInvoicesData);
wsPurchaseInvoices['!cols'] = [{ wch: 25 }, { wch: 22 }, { wch: 25 }, { wch: 18 }, { wch: 35 }];
XLSX.utils.book_append_sheet(workbook, wsPurchaseInvoices, '06_فواتير_المشتريات');

// 8. Purchase Invoice Items Sheet
const purchaseInvoiceItemsData = [
  ['رقم_الفاتورة (إجباري)', 'كود_الصنف (إجباري)', 'الكمية_المطلوبة (إجباري)', 'الكمية_المستلمة', 'سعر_الوحدة (إجباري)'],
  ['PUR-2024-001', 'SKU-001', 100, 100, 35],
  ['PUR-2024-001', 'SKU-002', 10, 10, 400],
  ['PUR-2024-002', 'SKU-004', 10, 10, 150]
];
const wsPurchaseInvoiceItems = XLSX.utils.aoa_to_sheet(purchaseInvoiceItemsData);
wsPurchaseInvoiceItems['!cols'] = [{ wch: 25 }, { wch: 22 }, { wch: 22 }, { wch: 18 }, { wch: 18 }];
XLSX.utils.book_append_sheet(workbook, wsPurchaseInvoiceItems, '07_بنود_المشتريات');

// 9. Sales Invoices Sheet
const salesInvoicesData = [
  ['رقم_الفاتورة (إجباري - فريد)', 'كود_العميل (إجباري)', 'تاريخ_الفاتورة (YYYY-MM-DD)', 'المبلغ_المدفوع', 'قيمة_الخصم', 'اسم_مندوب_المبيعات', 'ملاحظات'],
  ['SAL-2024-001', 'CUST-001', '2024-05-10', 1000, 50, 'أحمد محمود', 'طلب أسبوعي عادي'],
  ['SAL-2024-002', 'CUST-003', '2024-05-11', 450, 0, 'محمد علي', 'مبيعات نقدية للجمهور']
];
const wsSalesInvoices = XLSX.utils.aoa_to_sheet(salesInvoicesData);
wsSalesInvoices['!cols'] = [{ wch: 25 }, { wch: 22 }, { wch: 25 }, { wch: 18 }, { wch: 15 }, { wch: 22 }, { wch: 30 }];
XLSX.utils.book_append_sheet(workbook, wsSalesInvoices, '08_فواتير_المبيعات');

// 10. Sales Invoice Items Sheet
const salesInvoiceItemsData = [
  ['رقم_الفاتورة (إجباري)', 'كود_الصنف (إجباري)', 'الكمية (إجباري)', 'سعر_الوحدة_المباع_به (إجباري)'],
  ['SAL-2024-001', 'SKU-001', 20, 45],
  ['SAL-2024-001', 'SKU-003', 10, 30],
  ['SAL-2024-002', 'SKU-001', 10, 45]
];
const wsSalesInvoiceItems = XLSX.utils.aoa_to_sheet(salesInvoiceItemsData);
wsSalesInvoiceItems['!cols'] = [{ wch: 25 }, { wch: 22 }, { wch: 18 }, { wch: 25 }];
XLSX.utils.book_append_sheet(workbook, wsSalesInvoiceItems, '09_بنود_المبيعات');

// 11. Customer Payments Sheet
const customerPaymentsData = [
  ['كود_العميل (إجباري)', 'رقم_الفاتورة_المرتبطة (اختياري)', 'المبلغ (إجباري)', 'تاريخ_التحصيل (YYYY-MM-DD)', 'رقم_السند_أو_الإيصال', 'ملاحظات'],
  ['CUST-001', 'SAL-2024-001', 500, '2024-05-15', 'REC-1001', 'دفعة نقدية تحت حساب الفاتورة'],
  ['CUST-002', '', 1000, '2024-05-16', 'REC-1002', 'سداد جزئي من الحساب القديم']
];
const wsCustomerPayments = XLSX.utils.aoa_to_sheet(customerPaymentsData);
wsCustomerPayments['!cols'] = [{ wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 25 }, { wch: 22 }, { wch: 35 }];
XLSX.utils.book_append_sheet(workbook, wsCustomerPayments, '10_تحصيلات_العملاء');

// 12. Supplier Payments Sheet
const supplierPaymentsData = [
  ['كود_المورد (إجباري)', 'رقم_الفاتورة_المرتبطة (اختياري)', 'المبلغ (إجباري)', 'تاريخ_السداد (YYYY-MM-DD)', 'رقم_سند_الصرف', 'ملاحظات'],
  ['SUP-001', 'PUR-2024-001', 2000, '2024-05-20', 'PAY-2001', 'سداد دفعة للمورد بشيك / تحويل'],
  ['SUP-002', '', 1500, '2024-05-22', 'PAY-2002', 'سداد جزء من رصيد سابق']
];
const wsSupplierPayments = XLSX.utils.aoa_to_sheet(supplierPaymentsData);
wsSupplierPayments['!cols'] = [{ wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 25 }, { wch: 22 }, { wch: 35 }];
XLSX.utils.book_append_sheet(workbook, wsSupplierPayments, '11_مدفوعات_الموردين');

// 13. Cash Transactions Sheet
const cashTransactionsData = [
  ['النوع (إيداع / صرف) (إجباري)', 'المبلغ (إجباري)', 'البيان_أو_الوصف (إجباري)', 'التاريخ (YYYY-MM-DD) (إجباري)'],
  ['صرف', 350, 'فاتورة كهرباء ومياه المقر', '2024-05-02'],
  ['صرف', 120, 'مصروفات بوفية وضيافة', '2024-05-03'],
  ['إيداع', 5000, 'إيداع سيولة إضافية من المالك في الخزينة', '2024-05-04']
];
const wsCashTransactions = XLSX.utils.aoa_to_sheet(cashTransactionsData);
wsCashTransactions['!cols'] = [{ wch: 25 }, { wch: 18 }, { wch: 40 }, { wch: 25 }];
XLSX.utils.book_append_sheet(workbook, wsCashTransactions, '12_حركات_الخزينة');

// Write out to file
const outputPath = path.join(__dirname, '..', 'Data_Import_Template.xlsx');
XLSX.writeFile(workbook, outputPath);
console.log('Successfully generated Excel template at:', outputPath);

