// @ts-check
// The fake server's rows: one shop, four products, two months of account.
//
// These are shaped like the SERVER's rows, not like customer responses: they
// carry cost, the transfer of a check, coordinates and internal ids on purpose.
// The fake server sends them as they are, and `models.js` is what keeps them off
// the screen — `test/mock_server.test.mjs` proves it on every endpoint. The real
// server must not send them at all (contract §2); this is the second lock, not
// the first.

const DAY_MS = 24 * 60 * 60 * 1000;

/** @param {Date} base */
export function buildData(base) {
  /** An instant `days` ago at the given Tehran hour. */
  const ago = (/** @type {number} */ days, hour = 10, minute = 0) => {
    const d = new Date(base.getTime() - days * DAY_MS);
    d.setUTCHours(hour - 3, minute - 30, 0, 0);
    if (d.getTime() > base.getTime()) d.setTime(base.getTime() - 60_000);
    return d.toISOString();
  };
  const dayAgo = (/** @type {number} */ days) => new Date(base.getTime() - days * DAY_MS + 210 * 60_000).toISOString().slice(0, 10);

  const shop = {
    id: 'shop-0237',
    code: '0237',
    name: 'سوپرمارکت امید',
    owner_name: 'امید رضایی',
    phone: '09120000000',
    address: 'رشت، خیابان مطهری، نبش کوچه‌ی دهم، پلاک ۱۴',
    salesperson_name: 'دفتر فروش کندوج',
    credit_limit: 100_000_000,
    // Seller-only (D7.11, D5.6):
    latitude: 37.2808,
    longitude: 49.5832,
    territory_id: 'territory-1',
    created_by_user_id: 'user-owner',
  };

  // A second customer, of the ordinary class: a basket and nothing of an account (ADR 013).
  const regularShop = {
    ...shop,
    id: 'shop-0412',
    code: '0412',
    name: 'خواربار مهر',
    owner_name: 'مهری صادقی',
    phone: '09130000000',
    address: 'رشت، بلوار گیلان، پلاک ۸۸',
    credit_limit: 0,
  };

  const products = [
    { id: 'p-rice', description: 'برنج طارم هاشمی، در کیسه‌ی ۱۰ کیلوگرمی. دانه‌ی بلند و باریک، خوش‌عطر و خوش‌پخت؛ پس از پخت قد می‌کشد و دانه‌دانه می‌ماند. مناسب کته و چلوی آبکش. پیش از پخت یک تا دو ساعت خیس بخورد.', name: 'برنج طارم هاشمی', category_name: 'برنج', unit: 'کیلوگرم', quantity_step_milli: 1000, pack_unit: 'کیسه', pack_content_milli: 10_000, list_price: 1_900_000, stock_milli: 200_000, purchase_price: 1_650_000 },
    { id: 'p-tea', description: 'چای سیاه لاهیجان، فروش کیلویی با گام نیم‌کیلو. رنگ روشن و طعم ملایم، برای چای روزانه‌ی خانه و فروشگاه. برای هر قوری کوچک دو قاشق چای‌خوری کافی است؛ ده دقیقه روی حرارت ملایم دم بکشد.', name: 'چای سیاه لاهیجان', category_name: 'چای', unit: 'کیلوگرم', quantity_step_milli: 500, pack_unit: null, pack_content_milli: null, list_price: 1_500_000, stock_milli: 42_500, purchase_price: 1_180_000 },
    { id: 'p-sugar', description: 'شکر سفید دانه‌ریز و یکدست، در کیسه‌ی ۱۰ کیلوگرمی؛ برای مصرف خانگی، شیرینی‌پزی و فروشگاه‌ها. در جای خشک و دور از رطوبت نگهداری شود تا کلوخه نبندد.', name: 'شکر سفید', category_name: 'قند و شکر', unit: 'کیلوگرم', quantity_step_milli: 1000, pack_unit: 'کیسه', pack_content_milli: 10_000, list_price: 150_000, stock_milli: 0, purchase_price: 131_000 },
    { id: 'p-oil', description: 'روغن مایع آفتابگردان در بطری ۸۱۰ گرمی، کارتن ۱۲ عددی. مناسب پخت‌وپز روزانه، سالاد و سرخ‌کردن ملایم. در جای خنک و دور از نور مستقیم نگهداری شود و پس از باز شدن، درِ بطری بسته بماند.', name: 'روغن آفتابگردان ۸۱۰ گرمی', category_name: 'روغن', unit: 'عدد', quantity_step_milli: 1000, pack_unit: 'کارتن', pack_content_milli: 12_000, list_price: 720_000, stock_milli: 360_000, purchase_price: 655_000 },
  ];
  const [rice, tea, sugar] = products;

  let lineSeq = 0;
  /** @param {typeof products[number]} p @param {number} quantityMilli @param {number | null} [packContentMilli] */
  const line = (p, quantityMilli, packContentMilli = p.pack_content_milli) => {
    lineSeq += 1;
    const total = (p.list_price * quantityMilli) / 1000;
    return {
      id: `line-${lineSeq}`,
      product_id: p.id,
      product_name: p.name,
      unit: p.unit,
      quantity_milli: quantityMilli,
      unit_price: p.list_price,
      discount_amount: 0,
      line_total: total,
      pack_unit: p.pack_unit,
      pack_content_milli: p.pack_unit ? packContentMilli : null,
      unit_cost: p.purchase_price, // seller-only (ADR 006)
    };
  };

  const internal = { created_by_user_id: 'user-owner', device_id: 'device-1' };
  /**
   * @param {{ id: string, type: string, occurred_at: string, amount: number } & Record<string, any>} row
   * @returns {Record<string, any> & { id: string, type: string, occurred_at: string, amount: number }}
   */
  const tx = (row) => ({
    document_number: null,
    payment_method: null,
    reverses_id: null,
    reason_code: null,
    subtotal: null,
    discount_total: null,
    total: null,
    check_id: null,
    items: [],
    remarks: [],
    ...internal,
    ...row,
  });

  const transactions = [
    tx({ id: 'tx-open', type: 'openingBalance', occurred_at: ago(60, 9), amount: 12_000_000, reason_code: 'opening_balance' }),
    tx({ id: 'tx-inv-a', type: 'invoice', document_number: '1405-0237-0011', occurred_at: ago(45, 11), amount: 48_500_000, subtotal: 48_500_000, discount_total: 0, total: 48_500_000, items: [line(rice, 20_000), line(tea, 7_000)] }),
    tx({ id: 'tx-pay-a', type: 'payment', occurred_at: ago(45, 11, 5), amount: -20_000_000, payment_method: 'cash' }),
    tx({ id: 'tx-inv-b', type: 'invoice', document_number: '1405-0237-0012', occurred_at: ago(20, 12), amount: 36_000_000, subtotal: 36_000_000, discount_total: 0, total: 36_000_000, items: [line(rice, 15_000, 5_000), line(sugar, 50_000)] }),
    tx({ id: 'tx-ret', type: 'return', document_number: '1405-0237-0001', occurred_at: ago(18, 16), amount: -4_500_000, subtotal: 4_500_000, discount_total: 0, total: 4_500_000, reason_code: 'damaged', items: [line(tea, 3_000)], remarks: [{ id: 'rm-1', body: 'سه کیلو چای نم‌کشیده پس گرفته شد.', created_at: ago(18, 16, 10) }] }),
    tx({ id: 'tx-inv-c', type: 'invoice', document_number: '1405-0237-0013', occurred_at: ago(12, 10), amount: 15_000_000, subtotal: 15_000_000, discount_total: 0, total: 15_000_000, items: [line(tea, 10_000)] }),
    tx({ id: 'tx-rev-c', type: 'reversal', occurred_at: ago(12, 10, 20), amount: -15_000_000, reverses_id: 'tx-inv-c', reason_code: 'wrong_shop' }),
    tx({ id: 'tx-pay-chk', type: 'payment', occurred_at: ago(9, 13), amount: -30_000_000, payment_method: 'check', check_id: 'chk-1' }),
    tx({ id: 'tx-pay-b', type: 'payment', occurred_at: ago(7, 17), amount: -10_000_000, payment_method: 'transfer' }),
    tx({ id: 'tx-inv-d', type: 'invoice', document_number: '1405-0237-0014', occurred_at: ago(2, 11), amount: 62_400_000, subtotal: 63_000_000, discount_total: 600_000, total: 62_400_000, items: [line(rice, 30_000), line(sugar, 40_000)] }),
  ];

  const checks = [
    { id: 'chk-1', number: '458811', bank_name: 'ملی', amount: 30_000_000, due_date: dayAgo(10), status: 'cleared', received_at: ago(40, 12), transferred_to: null, transferred_at: null },
    { id: 'chk-2', number: '458812', bank_name: 'ملی', amount: 40_000_000, due_date: dayAgo(-3), status: 'received', received_at: ago(2, 11, 30), transferred_to: 'عمده‌فروشی کاظمی', transferred_at: ago(1, 9) },
    { id: 'chk-3', number: '120034', bank_name: 'صادرات', amount: 18_000_000, due_date: dayAgo(-24), status: 'deposited', received_at: ago(7, 17, 10), transferred_to: null, transferred_at: null },
    { id: 'chk-4', number: '777420', bank_name: 'تجارت', amount: 9_000_000, due_date: dayAgo(15), status: 'bounced', received_at: ago(30, 10), transferred_to: null, transferred_at: null },
  ].map((check) => ({ ...check, shop_id: shop.id, ...internal }));

  const acknowledgements = {
    'tx-inv-a': { state: 'confirmed', reason: null, decided_at: ago(44, 9) },
    'tx-inv-b': { state: 'auto', reason: null, decided_at: ago(17, 12) },
  };

  const orders = [
    {
      id: 'ord-seed',
      order_number: 'S-0007',
      status: 'delivered',
      created_at: ago(22, 20),
      note: 'لطفاً پیش از ظهر تحویل شود.',
      indicative_total: 45_500_000,
      resulting_transaction_id: 'tx-inv-b',
      items: [
        { product_id: rice.id, product_name: rice.name, unit: rice.unit, quantity_milli: 20_000, indicative_price: rice.list_price, pack_unit: rice.pack_unit, pack_content_milli: rice.pack_content_milli },
        { product_id: sugar.id, product_name: 'برنج عنبربو', unit: sugar.unit, quantity_milli: 50_000, indicative_price: sugar.list_price, pack_unit: sugar.pack_unit, pack_content_milli: sugar.pack_content_milli },
      ],
    },
  ];

  const notifications = [
    { id: 'n-6', kind: 'invoice_issued', body_fa: 'فاکتور تازه‌ای برای شما صادر شد. لطفاً آن را ببینید و تأیید کنید.', created_at: ago(2, 11, 1), link_type: 'transaction', link_id: 'tx-inv-d' },
    { id: 'n-5', kind: 'check_registered', body_fa: 'چک شماره‌ی ۴۵۸۸۱۲ بانک ملی ثبت شد.', created_at: ago(2, 11, 31), link_type: 'check', link_id: 'chk-2' },
    { id: 'n-4', kind: 'check_due_soon', body_fa: 'سررسید چک شماره‌ی ۴۵۸۸۱۲ سه روز دیگر است.', created_at: ago(0, 8), link_type: 'check', link_id: 'chk-2' },
    { id: 'n-3', kind: 'credit_limit_passed', body_fa: 'بدهی شما به سقف اعتبار نزدیک شده است.', created_at: ago(2, 11, 2), link_type: null, link_id: null },
    { id: 'n-2', kind: 'check_cleared', body_fa: 'چک شماره‌ی ۴۵۸۸۱۱ بانک ملی وصول شد و از بدهی شما کم شد.', created_at: ago(9, 13, 1), link_type: 'transaction', link_id: 'tx-pay-chk' },
    { id: 'n-1', kind: 'check_bounced', body_fa: 'چک شماره‌ی ۷۷۷۴۲۰ بانک تجارت برگشت خورد.', created_at: ago(14, 12), link_type: 'check', link_id: 'chk-4' },
  ];

  const messages = [
    { id: 'msg-1', subject: 'delivery', body: 'سلام، بار این هفته چه روزی می‌رسد؟', sender_role: 'buyer', created_at: ago(4, 18) },
    { id: 'msg-2', subject: 'delivery', body: 'سلام. سه‌شنبه پیش از ظهر تحویل می‌دهیم.', sender_role: 'salesperson', created_at: ago(3, 9, 30) },
  ];

  return { shop, regularShop, products, transactions, checks, acknowledgements, orders, notifications, messages, code: '12345' };
}
