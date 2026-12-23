import ExpoModulesCore
import StoreKit
import UIKit

/**
 The App Store subscription, and nothing else. Apple's own sheet takes the payment, and Apple keeps the receipt on
 this device. There is no Sprout account or server here, and nothing about a reader is ever passed in.
 */
public final class SproutStoreModule: Module {
  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("SproutStore")

    Events("change")

    OnCreate {
      // Renewals, refunds and purchases that a parent approves later arrive here.
      self.updates = Task { [weak self] in
        for await result in StoreKit.Transaction.updates {
          if case .verified(let transaction) = result {
            await transaction.finish()
          }
          self?.sendEvent("change", [:])
        }
      }
    }

    OnDestroy {
      self.updates?.cancel()
      self.updates = nil
    }

    /// The price and period exactly as the App Store shows them here, or nothing when it cannot be reached.
    AsyncFunction("offer") { (id: String) async throws -> [String: Any]? in
      guard let product = try await StoreKit.Product.products(for: [id]).first, let plan = product.subscription else {
        return nil
      }
      var offer: [String: Any] = [
        "price": product.displayPrice,
        "unit": SproutStoreModule.name(of: plan.subscriptionPeriod.unit),
        "count": plan.subscriptionPeriod.value
      ]
      if let trial = plan.introductoryOffer, trial.paymentMode == .freeTrial, await plan.isEligibleForIntroOffer {
        offer["freeUnit"] = SproutStoreModule.name(of: trial.period.unit)
        offer["freeCount"] = trial.period.value * trial.periodCount
      }
      return offer
    }

    /// True while the plan is paid for, including Apple's grace period. It works without the internet.
    AsyncFunction("active") { (id: String) async -> Bool in
      for await result in StoreKit.Transaction.currentEntitlements {
        if case .verified(let transaction) = result, transaction.productID == id, transaction.revocationDate == nil {
          return true
        }
      }
      return false
    }

    AsyncFunction("buy") { (id: String) async throws -> String in
      guard AppStore.canMakePayments else {
        return "restricted"
      }
      guard let product = try await StoreKit.Product.products(for: [id]).first else {
        return "unavailable"
      }
      let result: StoreKit.Product.PurchaseResult
      if #available(iOS 17.0, *), let scene = await SproutStoreModule.activeScene() {
        result = try await product.purchase(confirmIn: scene)
      } else {
        result = try await product.purchase()
      }
      switch result {
      case .success(.verified(let transaction)):
        await transaction.finish()
        return "bought"
      case .success(.unverified):
        return "unverified"
      case .pending:
        return "pending"
      case .userCancelled:
        return "cancelled"
      @unknown default:
        return "cancelled"
      }
    }

    /// Asks the App Store again, for a new device or after reinstalling. Apple may ask for the account password.
    AsyncFunction("restore") { () async throws -> Void in
      try await AppStore.sync()
    }

    /// Apple's own page to change or cancel the plan.
    AsyncFunction("manage") { () async throws -> Bool in
      guard let scene = await SproutStoreModule.activeScene() else {
        return false
      }
      try await AppStore.showManageSubscriptions(in: scene)
      return true
    }
  }

  private static func name(of unit: StoreKit.Product.SubscriptionPeriod.Unit) -> String {
    switch unit {
    case .day: return "day"
    case .week: return "week"
    case .month: return "month"
    case .year: return "year"
    @unknown default: return "month"
    }
  }

  @MainActor
  private static func activeScene() -> UIWindowScene? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    return scenes.first { $0.activationState == .foregroundActive } ?? scenes.first
  }
}
