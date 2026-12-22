export type PaddleDiscountType = "flat" | "flat_per_seat" | "percentage";

export type PaddleDiscountCandidate = {
	id: string;
	status: string;
	mode?: string | null;
	description: string;
	enabledForCheckout: boolean;
	code: string | null;
	type: PaddleDiscountType;
	amount: string;
	currencyCode: string | null;
	recur: boolean;
	maximumRecurringIntervals: number | null;
	usageLimit: number | null;
	timesUsed: number | null;
	restrictTo: string[] | null;
	expiresAt: string | null;
	customData?: Record<string, unknown> | null;
	createdAt?: string | null;
	updatedAt?: string | null;
};

export type SelectedPaddleDiscount = Pick<
	PaddleDiscountCandidate,
	"id" | "code" | "type" | "currencyCode"
> & {
	eligiblePriceIds: string[];
};

export type DiscountValidationReason =
	| "not_found"
	| "disabled"
	| "expired"
	| "usage_limit_reached"
	| "not_eligible";

export type DiscountCodeValidationResult =
	| { ok: true; discount: SelectedPaddleDiscount }
	| { ok: false; reason: DiscountValidationReason };

const PADDLE_DISCOUNT_CODE_PATTERN = /^[a-zA-Z0-9]{1,32}$/;

export function normalizeDiscountCode(raw: string): string | null {
	const trimmed = raw.trim();
	if (!PADDLE_DISCOUNT_CODE_PATTERN.test(trimmed)) {
		return null;
	}
	return trimmed.toUpperCase();
}

export function isDiscountExpired(
	expiresAt: string | null | undefined,
	now = Date.now(),
): boolean {
	if (!expiresAt) return false;
	const parsed = Date.parse(expiresAt);
	if (!Number.isFinite(parsed)) return true;
	return parsed <= now;
}

export function isDiscountUsageExhausted(
	usageLimit: number | null | undefined,
	timesUsed: number | null | undefined,
): boolean {
	if (usageLimit === null || usageLimit === undefined) return false;
	return (timesUsed ?? 0) >= usageLimit;
}

export function isDiscountUsable(
	discount: PaddleDiscountCandidate,
	now = Date.now(),
): boolean {
	if (discount.status !== "active") return false;
	if (discount.mode && discount.mode !== "standard") return false;
	if (isDiscountExpired(discount.expiresAt, now)) return false;
	if (isDiscountUsageExhausted(discount.usageLimit, discount.timesUsed)) {
		return false;
	}
	return true;
}

export function getEligiblePriceIds(
	discount: Pick<PaddleDiscountCandidate, "restrictTo">,
	allowedPriceIds: readonly string[],
	priceToProductId: Readonly<Record<string, string>> = {},
): string[] {
	const uniquePriceIds = Array.from(new Set(allowedPriceIds.filter(Boolean)));
	if (!discount.restrictTo || discount.restrictTo.length === 0) {
		return uniquePriceIds;
	}
	const restricted = new Set(discount.restrictTo);
	return uniquePriceIds.filter((priceId) => {
		if (restricted.has(priceId)) return true;
		const productId = priceToProductId[priceId];
		return Boolean(productId && restricted.has(productId));
	});
}

function selectDiscount(
	discount: PaddleDiscountCandidate,
	eligiblePriceIds: string[],
	includeCode = false,
): SelectedPaddleDiscount {
	return {
		id: discount.id,
		code: includeCode ? discount.code : null,
		type: discount.type,
		currencyCode: discount.currencyCode,
		eligiblePriceIds,
	};
}

function getDiscountSortTimestamp(discount: PaddleDiscountCandidate): number {
	const raw = discount.updatedAt ?? discount.createdAt;
	if (!raw) return 0;
	const parsed = Date.parse(raw);
	return Number.isFinite(parsed) ? parsed : 0;
}

// A checkout code or an internal discount must never become a public offer
// just because it is the only active discount in the catalog.
export function selectAutomaticDiscounts(
	discounts: readonly PaddleDiscountCandidate[],
	allowedPriceIds: readonly string[],
	priceToProductId: Readonly<Record<string, string>> = {},
	now = Date.now(),
): Record<string, SelectedPaddleDiscount> {
	const promotions = discounts
		.filter(
			(discount) =>
				discount.customData?.autoApply === true &&
				isDiscountUsable(discount, now),
		)
		.sort((a, b) => getDiscountSortTimestamp(b) - getDiscountSortTimestamp(a));

	const discountsByPriceId: Record<string, SelectedPaddleDiscount> = {};
	for (const promotion of promotions) {
		const ids = getEligiblePriceIds(
			promotion,
			allowedPriceIds,
			priceToProductId,
		);
		const offer = selectDiscount(promotion, ids);
		for (const priceId of ids) discountsByPriceId[priceId] ??= offer;
	}
	return discountsByPriceId;
}

export function findDiscountByCode(
	discounts: readonly PaddleDiscountCandidate[],
	rawCode: string,
	allowedPriceIds: readonly string[],
	priceToProductId: Readonly<Record<string, string>> = {},
	now = Date.now(),
): DiscountCodeValidationResult {
	const normalized = normalizeDiscountCode(rawCode);
	if (!normalized) {
		return { ok: false, reason: "not_found" };
	}

	const match = discounts.find(
		(discount) =>
			(!discount.mode || discount.mode === "standard") &&
			discount.code?.toUpperCase() === normalized,
	);

	if (!match) {
		return { ok: false, reason: "not_found" };
	}

	if (!match.enabledForCheckout) {
		return { ok: false, reason: "disabled" };
	}

	if (
		match.status === "used" ||
		isDiscountUsageExhausted(match.usageLimit, match.timesUsed)
	) {
		return { ok: false, reason: "usage_limit_reached" };
	}

	if (match.status !== "active" || isDiscountExpired(match.expiresAt, now)) {
		return { ok: false, reason: "expired" };
	}

	const eligiblePriceIds = getEligiblePriceIds(
		match,
		allowedPriceIds,
		priceToProductId,
	);
	if (eligiblePriceIds.length === 0) {
		return { ok: false, reason: "not_eligible" };
	}

	return {
		ok: true,
		discount: selectDiscount(match, eligiblePriceIds, true),
	};
}
