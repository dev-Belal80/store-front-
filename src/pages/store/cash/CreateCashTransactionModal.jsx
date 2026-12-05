import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Plus, Tag, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { createCashTransaction } from '../../../api/cash';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { formatCurrency } from '../../../utils/formatters';

const DEFAULT_EXPENSE_TAGS = [
  'مصروفات بوفية وضيافة',
  'إيجار المحل / المقر',
  'فاتورة كهرباء ومياه',
  'نثريات وصيانة',
  'أجور وسلفيات موظفين',
  'مصاريف شحن ونقل',
];

const DEFAULT_DEPOSIT_TAGS = [
  'إيداع سيولة من المالك',
  'توريد نقدية إضافية',
  'استرداد سلفة مؤقتة',
  'إيرادات متفرقة',
];

const TAGS_STORAGE_KEYS = {
  out: 'cash_expense_quick_tags',
  in: 'cash_deposit_quick_tags',
};

const loadStoredTags = (type) => {
  const defaults = type === 'out' ? DEFAULT_EXPENSE_TAGS : DEFAULT_DEPOSIT_TAGS;
  try {
    const raw = localStorage.getItem(TAGS_STORAGE_KEYS[type]);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaults;
  } catch {
    return defaults;
  }
};

const saveStoredTags = (type, tags) => {
  try {
    localStorage.setItem(TAGS_STORAGE_KEYS[type], JSON.stringify(tags));
  } catch {
    // Ignore storage quota errors
  }
};

export default function CreateCashTransactionModal({
  isOpen,
  onClose,
  onSuccess,
  currentBalance = 0,
  defaultType = 'out',
}) {
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [tagsByType, setTagsByType] = useState(() => ({
    out: loadStoredTags('out'),
    in: loadStoredTags('in'),
  }));
  const [newTagText, setNewTagText] = useState('');
  const [isManagingTags, setIsManagingTags] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setType(defaultType);
      setAmount('');
      setDescription('');
      setNewTagText('');
      setIsManagingTags(false);
      setTransactionDate(new Date().toISOString().split('T')[0]);
    }
  }, [isOpen, defaultType]);

  const mutation = useMutation({
    mutationFn: (payload) => createCashTransaction(payload),
    onSuccess: (res) => {
      const msg = res?.data?.message || (type === 'out' ? 'تم تسجيل المصروف النقدي بنجاح' : 'تم تسجيل الإيداع النقدي بنجاح');
      toast.success(msg);
      onSuccess?.();
      onClose();
    },
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.amount?.[0] ||
        error?.response?.data?.errors?.description?.[0] ||
        'تعذر حفظ الحركة النقدية';
      toast.error(message);
    },
  });

  if (!isOpen) return null;

  const numAmount = Number(amount) || 0;
  const isWithdrawalExceeding = type === 'out' && numAmount > currentBalance;
  const quickTags = tagsByType[type] || [];

  const handleAddTag = () => {
    const trimmed = newTagText.trim();
    if (!trimmed) return;

    if (quickTags.includes(trimmed)) {
      setDescription(trimmed);
      setNewTagText('');
      return;
    }

    const updated = [...quickTags, trimmed];
    setTagsByType((prev) => ({ ...prev, [type]: updated }));
    saveStoredTags(type, updated);
    setDescription(trimmed);
    setNewTagText('');
    toast.success('تمت إضافة السبب إلى القائمة');
  };

  const handleRemoveTag = (tagToRemove) => {
    const updated = quickTags.filter((tag) => tag !== tagToRemove);
    setTagsByType((prev) => ({ ...prev, [type]: updated }));
    saveStoredTags(type, updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!numAmount || numAmount <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح أكبر من صفر');
      return;
    }

    if (!description.trim()) {
      toast.error('يرجى كتابة البيان أو تفاصيل الحركة');
      return;
    }

    if (isWithdrawalExceeding) {
      toast.error('المبلغ المراد سحبه يتجاوز رصيد الخزنة الحالي');
      return;
    }

    mutation.mutate({
      type,
      amount: numAmount,
      description: description.trim(),
      transaction_date: transactionDate,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl transition-all border border-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl font-bold ${
                type === 'out' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {type === 'out' ? <ArrowUpRight className="h-6 w-6" /> : <ArrowDownLeft className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {type === 'out' ? 'سحب / مصروفات نقدية' : 'إيداع نقدي بالخزنة'}
              </h2>
              <p className="text-xs text-slate-500">
                تسجيل حركة نقدية غير مرتبطة بفواتير سداد أو بيع
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Tabs Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100/80 p-1.5 text-sm font-medium">
            <button
              type="button"
              onClick={() => setType('out')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 transition-all ${
                type === 'out'
                  ? 'bg-red-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>سحب / مصروفات (صادر)</span>
            </button>
            <button
              type="button"
              onClick={() => setType('in')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 transition-all ${
                type === 'in'
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>إيداع نقدي (وارد)</span>
            </button>
          </div>

          {/* Current Balance Banner */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 border border-slate-100 text-xs">
            <span className="text-slate-500 font-medium">رصيد الخزنة المتاح حالياً:</span>
            <span className="font-mono font-bold text-slate-800 text-sm">{formatCurrency(currentBalance)}</span>
          </div>

          {/* Amount Field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              المبلغ النقدي *
            </label>
            <div className="relative">
              <Input
                type="number"
                min="0.01"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`h-11 pl-10 pr-3 font-mono text-lg font-bold ${
                  isWithdrawalExceeding ? 'border-red-400 focus:ring-red-400' : ''
                }`}
                required
                autoFocus
              />
              {/* <DollarSign className="absolute left-3 top-3 h-5 w-5 text-slate-400" /> */}
            </div>

            {isWithdrawalExceeding && (
              <div className="flex items-center gap-1.5 text-xs text-red-600 font-medium mt-1">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>المبلغ المطلوب أكبر من رصيد الخزنة المتاح ({formatCurrency(currentBalance)})</span>
              </div>
            )}
          </div>

          {/* Transaction Date Field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">تاريخ الحركة</label>
            <Input
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="h-10 text-sm"
            />
          </div>

          {/* Description / Notes Field */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              البيان / سبب المصروف أو الإيداع *
            </label>
            <Input
              type="text"
              placeholder={type === 'out' ? 'مثال: شراء بوفية للعمل، إيجار المحل...' : 'مثال: إيداع رأس مال، توريد نقدية...'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-10 text-sm"
              required
            />

            {/* Quick Suggestions Chips (User-Controlled) */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                  <Tag size={12} />
                  <span>أسباب سريعة محفوظة (تختار منها أو تديرها):</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsManagingTags((prev) => !prev)}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
                >
                  {isManagingTags ? 'إنهاء التعديل' : 'إدارة القائمة'}
                </button>
              </div>

              {isManagingTags && (
                <div className="flex items-center gap-1.5">
                  <Input
                    type="text"
                    placeholder="أضف سببًا جديدًا للقائمة..."
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddTag}
                    className="h-8 px-2.5 text-xs shrink-0 flex items-center gap-1"
                  >
                    <Plus size={13} />
                    <span>إضافة</span>
                  </Button>
                </div>
              )}

              {quickTags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {quickTags.map((tag) => {
                    const isSelected = description.trim() === tag;
                    return (
                      <div
                        key={tag}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors ${
                          isSelected
                            ? 'bg-slate-800 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setDescription(tag)}
                          className="text-right"
                        >
                          {tag}
                        </button>
                        {isManagingTags && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className={`rounded-full p-0.5 transition-colors ${
                              isSelected ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-red-100 text-slate-400 hover:text-red-600'
                            }`}
                            title="حذف من القائمة"
                          >
                            <X size={11} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  لا توجد أسباب محفوظة. اضغط "إدارة القائمة" لإضافة أسباب متكررة أو اكتب البيان مباشرة.
                </p>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <Button
              type="submit"
              disabled={mutation.isPending || isWithdrawalExceeding}
              className={`flex-1 h-11 text-sm font-bold text-white transition-all shadow-sm ${
                type === 'out'
                  ? 'bg-red-600 hover:bg-red-700 active:bg-red-800'
                  : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
              }`}
            >
              {mutation.isPending
                ? 'جاري التسجيل...'
                : type === 'out'
                ? 'تأكيد تسجيل المصروف النقدي'
                : 'تأكيد تسجيل الإيداع النقدي'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-11 px-5 text-sm font-medium border-slate-200 hover:bg-slate-100"
            >
              إلغاء
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
