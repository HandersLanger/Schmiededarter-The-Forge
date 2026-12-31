// Exposed pure domain helpers are also tested with Node. Firebase operations are
// wired by the existing authenticated admin app, not by an additional service.
export {allocateManualGroups,manualLivePayload,assertManualOwnership,finishManualDay} from './manual-matchday.mjs';
export {planMonthClosure,monthAward2027,monthStats,confirmedMonths,leagueLedger} from './season-statistics.mjs';
