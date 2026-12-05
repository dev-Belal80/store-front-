import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowDownLeft,
  ArrowUpCircle,
  ArrowUpRight,
  Landmark,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  deleteCashTransaction,
  getCashBalance,
  getCashTransactions,
} from '../../../api/cash';
import DataTable from '../../../components/shared/DataTable';
import LoadingSpinner from '../../../components/shared/LoadingSpinner';
import PageHeader from '../../../components/shared/PageHeader';
import PaginationControls from '../../../components/shared/PaginationControls';
import StatsCard from '../../../components/shared/StatsCard';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import CreateCashTransactionModal from './CreateCashTransactionModal';

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const extractPayload = (response) => response?.data?.data ?? response?.data ?? {};

const isManualTransaction = (row) => {
  const allowed = ['manual_expense', 'manual_deposit', 'manual_cash', 'cash_expense', 'cash_deposit'];
  return allowed.includes(row?.reference_type) || !row?.reference_type;
};

const isInType = (value, rawType) => {
  const normalized = String(value || rawType || '').toLowerCase();
  return normalized === 'in' || normalized === 'قبض' || normalized === 'وارد';
};

export default function CashTransactionsPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'out' | 'in'
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('out');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  const balanceQuery = useQuery({
    queryKey: ['cash-balance'],
    queryFn: async () => extractPayload(await getCashBalance()),
  });

  const transactionsQuery = useQuery({
    queryKey: ['cash-transactions', page, perPage, typeFilter, debouncedSearch, fromDate, toDate],
    queryFn: async () => {
      const params = {
        page,
        per_page: perPage,
      };
      if (typeFilter !== 'all') params.type = typeFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;

      return (await getCashTransactions(params))?.data ?? {};
    },
    keepPreviousData: true,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 404 || status === 405) return false;
      return failureCount < 2;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteCashTransaction(id),
    onSuccess: () => {
      toast.success('تم حذف الحركة النقدية بنجاح');
      queryClient.invalidateQueries({ queryKey: ['cash-balance'] });
      queryClient.invalidateQueries({ queryKey: ['cash-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['cash-daily-report'] });
    },
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.transaction?.[0] ||
        'تعذر حذف الحركة النقدية';
      toast.error(message);
    },
  });

  const balancePayload = balanceQuery.data || {};
  const currentBalance = toNumber(balancePayload?.current_balance ?? balancePayload?.balance);

  const payload = useMemo(() => transactionsQuery.data || {}, [transactionsQuery.data]);
  const paginatedWrapper = useMemo(() => {
    if (Array.isArray(payload?.transactions?.data)) return payload.transactions;
    if (Array.isArray(payload?.data?.data)) return payload.data;
    if (Array.isArray(payload?.data)) return payload;
    return null;
  }, [payload]);

  const transactions = useMemo(() => {
    if (Array.isArray(paginatedWrapper?.data)) return paginatedWrapper.data;
    if (Array.isArray(payload?.transactions)) return payload.transactions;
    if (Array.isArray(payload)) return payload;
    return [];
  }, [paginatedWrapper, payload]);

  const pagination = {
    page: toNumber(paginatedWrapper?.current_page ?? paginatedWrapper?.page, page),
    perPage: toNumber(paginatedWrapper?.per_page ?? paginatedWrapper?.perPage, perPage),
    total: toNumber(paginatedWrapper?.total, transactions.length),
    lastPage: toNumber(paginatedWrapper?.last_page ?? paginatedWrapper?.lastPage, 1),
  };

  const summaryTotals = useMemo(() => {
    const computedIn = transactions.reduce(
      (sum, item) => (isInType(item.type || item.transaction_type || item.direction, item.raw_type) ? sum + toNumber(item.amount) : sum),
      0
    );
    const computedOut = transactions.reduce(
      (sum, item) => (!isInType(item.type || item.transaction_type || item.direction, item.raw_type) ? sum + toNumber(item.amount) : sum),
      0
    );

    const totalIn = payload?.total_in !== undefined ? toNumber(payload.total_in) : computedIn;
    const totalOut = payload?.total_out !== undefined ? toNumber(payload.total_out) : computedOut;

    return {
      totalIn,
      totalOut,
      net: payload?.net !== undefined ? toNumber(payload.net) : totalIn - totalOut,
    };
  }, [payload, transactions]);

  const handleOpenModal = (type) => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const handleDeleteTransaction = (row) => {
    if (!row?.id) return;
    if (window.confirm(`هل أنت متأكد من حذف الحركة النقدية: "${row.description}" بمبلغ ${formatCurrency(row.amount)}؟`)) {
      deleteMutation.mutate(row.id);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setTypeFilter('all');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const endpointErrorStatus = transactionsQuery.error?.response?.status;
  const isEndpointMissing = endpointErrorStatus === 404 || endpointErrorStatus === 405;

  const columns = [
    {
      key: 'transaction_date',
      label: 'التاريخ',
      render: (value, row) => {
        const rawDate = value || row?.date || row?.created_at;
        return <span className="text-sm text-slate-700">{formatDate(rawDate)}</span>;
      },
    },
    {
      key: 'type',
      label: 'النوع',
      render: (value, row) => {
        const isIn = isInType(value, row?.raw_type);
        return (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isIn ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
            }`}
          >
            {isIn ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
            {isIn ? 'إيداع نقدي (وارد)' : 'سحب / مصروف (صادر)'}
          </span>
        );
      },
    },
    {
      key: 'description',
      label: 'البيان / سبب المصروف أو الإيداع',
      render: (value, row) => (
        <div>
          <span className="font-medium text-slate-800">{value || '—'}</span>
          {row?.reference_type && (
            <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
              {row.reference_type === 'manual_expense'
                ? 'مصروف نقدي'
                : row.reference_type === 'manual_deposit'
                ? 'إيداع نقدي'
                : row.reference_type}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'المبلغ',
      render: (value) => <span className="font-mono font-bold">{formatCurrency(toNumber(value))}</span>,
    },
    {
      key: 'actions',
      label: 'إجراءات',
      render: (_, row) => {
        if (!isManualTransaction(row) || !row?.id) return null;
        return (
          <button
            type="button"
            onClick={() => handleDeleteTransaction(row)}
            disabled={deleteMutation.isPending}
            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
            title="حذف الحركة النقدية"
          >
            <Trash2 size={16} />
          </button>
        );
      },
    },
  ];

  const rowClassName = (row) => {
    const isIn = isInType(row?.type || row?.transaction_type || row?.direction, row?.raw_type);
    return isIn ? 'bg-emerald-50/40' : 'bg-red-50/40';
  };

  if (balanceQuery.isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <PageHeader
        title="سجل المصروفات والإيداعات النقدية"
        subtitle="عرض دائم لكافة حركات السحب والمصروفات والإيداعات النقدية بالخزنة"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/store/cash">
              <Button type="button" variant="outline">
                تقرير الخزنة اليومي
              </Button>
            </Link>

            <Button
              type="button"
              onClick={() => handleOpenModal('out')}
              className="bg-red-600 hover:bg-red-700 text-white font-medium shadow-sm transition-all flex items-center gap-2"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>سحب / مصروفات نقدية</span>
            </Button>

            <Button
              type="button"
              onClick={() => handleOpenModal('in')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition-all flex items-center gap-2"
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>إيداع نقدي بالخزنة</span>
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatsCard title="الرصيد الحالي بالخزنة" value={formatCurrency(currentBalance)} icon={Wallet} color="blue" />
        <StatsCard title="إجمالي الإيداعات" value={formatCurrency(summaryTotals.totalIn)} icon={ArrowDownCircle} color="green" />
        <StatsCard title="إجمالي المصروفات" value={formatCurrency(summaryTotals.totalOut)} icon={ArrowUpCircle} color="red" />
        <StatsCard
          title="صافي الحركات المعروضة"
          value={formatCurrency(summaryTotals.net)}
          icon={Landmark}
          color={summaryTotals.net >= 0 ? 'green' : 'amber'}
        />
      </div>

      {/* Filters */}
      <div className="mb-4 grid gap-3 rounded-xl border border-border bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-5">
        <div className="relative xl:col-span-2">
          <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            type="text"
            placeholder="بحث في البيان / سبب المصروف أو الإيداع..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-9"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-lg border border-border bg-white px-3 text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <option value="all">كل الحركات (مصروف وإيداع)</option>
          <option value="out">سحب / مصروفات نقدية فقط</option>
          <option value="in">إيداعات نقدية فقط</option>
        </select>

        <Input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          title="من تاريخ"
        />

        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            title="إلى تاريخ"
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleResetFilters}
            title="إعادة ضبط الفلاتر"
            className="shrink-0 px-3"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isEndpointMissing ? (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700" />
            <span>مسار جلب الحركات غير مفعّل في الباك إند بعد</span>
          </div>
          <p className="mt-1 text-xs text-amber-800">
            هذه الصفحة جاهزة وتستدعي <code className="rounded bg-amber-100 px-1 py-0.5">GET /store/cash/transactions</code>، بينما الباك إند يدعم حالياً <code className="rounded bg-amber-100 px-1 py-0.5">POST</code> فقط على هذا المسار.
          </p>
        </div>
      ) : transactionsQuery.isLoading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          columns={columns}
          data={transactions.map((item, index) => ({
            id: item.id ?? index,
            raw_type: item.raw_type,
            reference_type: item.reference_type,
            transaction_date: item.transaction_date || item.date || item.created_at,
            type: item.type || item.transaction_type || item.direction,
            description: item.description || item.notes || '',
            amount: item.amount,
          }))}
          loading={transactionsQuery.isFetching}
          rowClassName={rowClassName}
          emptyMessage="لا توجد حركات مصروفات أو إيداعات نقدية مطابقة"
        />
      )}

      <PaginationControls
        page={pagination.page}
        perPage={pagination.perPage}
        total={pagination.total}
        lastPage={pagination.lastPage}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPerPageChange={(nextPerPage) => {
          setPerPage(nextPerPage);
          setPage(1);
        }}
      />

      <CreateCashTransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultType={modalType}
        currentBalance={currentBalance}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['cash-balance'] });
          queryClient.invalidateQueries({ queryKey: ['cash-transactions'] });
          queryClient.invalidateQueries({ queryKey: ['cash-daily-report'] });
        }}
      />
    </div>
  );
}
