import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShoppingBag, Check } from 'lucide-react-native';
import { useStyles, useThemeColors, useSettings } from '../static/settingsStore';
import { PLANS, PLAN_IDS, getPlan, TEST_PRODUCTS, TEST_MODE_NOTE } from '../static/shop';
import { ScreenFooter } from '../static/screenFooter';
import { AeroBackdrop } from '../static/aeroBackdrop';

function PlanFeatures({ features }) {
  const styles = useStyles();
  const colors = useThemeColors();
  return (
    <View style={styles.shopPlanFeatures}>
      {features.map(feature => (
        <View key={feature} style={styles.shopFeatureRow}>
          <Check size={15} color={colors.accent} strokeWidth={2.5} />
          <Text style={styles.shopFeatureText}>{feature}</Text>
        </View>
      ))}
    </View>
  );
}

function SubscriptionCard({ plan, onManage }) {
  const styles = useStyles();

  return (
    <View style={styles.shopPlanCard}>
      <Text style={styles.shopPlanEyebrow}>Your subscription · Test mode</Text>

      <View style={styles.shopPlanHeader}>
        <Text style={styles.shopPlanName}>
          {plan.name}
          <Text style={styles.shopPlanTier}> · {plan.tier}</Text>
        </Text>
        <Text style={styles.shopPlanPrice}>{plan.price}</Text>
      </View>

      <Text style={styles.shopPlanTagline}>{plan.tagline}</Text>

      <PlanFeatures features={plan.features} />

      <TouchableOpacity style={styles.shopPlanButton} activeOpacity={0.85} onPress={onManage}>
        <Text style={styles.shopPlanButtonText}>
          {plan.id === 'free' ? 'See plans' : 'Change plan'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function ProductCard({ product, onPress }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const Icon = product.icon ?? ShoppingBag;

  return (
    <TouchableOpacity style={styles.shopProductCard} activeOpacity={0.85} onPress={onPress}>
      <View style={[styles.shopProductBadge, { backgroundColor: `${colors.accent}1f` }]}>
        <Icon size={22} color={colors.accent} strokeWidth={2} />
      </View>
      <View style={styles.shopProductBody}>
        <Text style={styles.shopProductName}>{product.name}</Text>
        <Text style={styles.shopProductBlurb}>{product.blurb}</Text>
      </View>
      <Text style={styles.shopProductPrice}>{product.price}</Text>
    </TouchableOpacity>
  );
}

function PlansModal({ visible, currentId, onClose, onChoose }) {
  const styles = useStyles();

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Choose your plan</Text>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
          >
            {PLAN_IDS.map(id => {
              const plan = PLANS[id];
              const current = id === currentId;
              return (
                <View
                  key={id}
                  style={[styles.shopModalPlan, current && styles.shopModalPlanCurrent]}
                >
                  <Text style={styles.shopModalPlanTier}>{plan.tier}</Text>
                  <View style={styles.shopModalPlanHead}>
                    <Text style={styles.shopModalPlanName}>{plan.name}</Text>
                    <Text style={styles.shopModalPlanPrice}>{plan.price}</Text>
                  </View>
                  <Text style={styles.shopModalPlanTagline}>{plan.tagline}</Text>

                  <PlanFeatures features={plan.features} />

                  {current ? (
                    <View style={styles.shopModalPlanCurrentTag}>
                      <Text style={styles.shopModalPlanCurrentTagText}>Current plan</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.shopModalPlanButton}
                      activeOpacity={0.85}
                      onPress={() => onChoose(id)}
                    >
                      <Text style={styles.shopModalPlanButtonText}>
                        Choose {plan.name}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}

            <Text style={styles.shopModalNote}>{TEST_MODE_NOTE}</Text>
          </ScrollView>

          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <Text style={styles.buttonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function ShopScreen() {
  const styles = useStyles();
  const { settings, setSetting } = useSettings();
  const plan = getPlan(settings.subscriptionPlan);
  const [plansOpen, setPlansOpen] = useState(false);

  const comingSoon = () =>
    Alert.alert('Coming soon', "The store isn't live yet.");

  const choosePlan = id => {
    setSetting('subscriptionPlan')(id);
    setPlansOpen(false);
  };

  return (
    <SafeAreaView style={styles.shopScreen} edges={['top']}>
      <AeroBackdrop />
      <ScrollView style={styles.screenScroll} contentContainerStyle={styles.shopContent}>
        <Text style={styles.screenTitle}>Shop</Text>

        <SubscriptionCard plan={plan} onManage={() => setPlansOpen(true)} />

        <Text style={styles.settingsGroupHeader}>Store</Text>
        {TEST_PRODUCTS.map(product => (
          <ProductCard key={product.id} product={product} onPress={comingSoon} />
        ))}

        <Text style={styles.shopDisclaimer}>
          Placeholder products — the store isn't live yet. Real items and pricing
          arrive closer to launch.
        </Text>

        <ScreenFooter icon={ShoppingBag} />
      </ScrollView>

      <PlansModal
        visible={plansOpen}
        currentId={plan.id}
        onClose={() => setPlansOpen(false)}
        onChoose={choosePlan}
      />
    </SafeAreaView>
  );
}
