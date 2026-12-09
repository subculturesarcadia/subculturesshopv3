import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { findProductOption } from '../src/domain/catalog';
import {
  buildStripeCheckoutFormParams,
  isSafeStripeCheckoutUrl,
  isValidStripeSessionId,
  verifyStripeWebhookSignature,
} from './stripe';

test('buildStripeCheckoutFormParams derives exact server catalog unit amounts', () => {
  const match = findProductOption('prod-outfit-bundle', 'outfit-2')!;
  const params = buildStripeCheckoutFormParams({
    entries: [
      {
        product: match.product,
        option: match.option,
        primaryAesthetic: 'fairy',
        styleBlend: ['alternative'],
        quantity: 1,
      },
    ],
    customerEmail: 'buyer@example.com',
    customerName: 'Maya Chen',
    successUrl: 'https://shop.example.com/checkout/success?session_id={CHECKOUT_SESSION_ID}',
    cancelUrl: 'https://shop.example.com/checkout?canceled=1',
  });

  assert.equal(params.get('mode'), 'payment');
  assert.equal(params.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(params.get('line_items[0][price_data][unit_amount]'), '15000');
  assert.equal(params.get('line_items[0][quantity]'), '1');
  assert.equal(params.get('customer_email'), 'buyer@example.com');
  assert.match(
    params.get('line_items[0][price_data][product_data][description]') || '',
    /FAIRY \+ alternative/i,
  );
});

test('isValidStripeSessionId and isSafeStripeCheckoutUrl block malformed or non-Stripe inputs', () => {
  assert.equal(isValidStripeSessionId('cs_test_a1B2c3D4e5F6'), true);
  assert.equal(isValidStripeSessionId('cs_live_999888777aaa'), true);
  assert.equal(isValidStripeSessionId('../evil/path'), false);
  assert.equal(isValidStripeSessionId('not_a_session'), false);

  assert.equal(isSafeStripeCheckoutUrl('https://checkout.stripe.com/c/pay/cs_test_123'), true);
  assert.equal(isSafeStripeCheckoutUrl('http://checkout.stripe.com/c/pay/cs_test_123'), false);
  assert.equal(isSafeStripeCheckoutUrl('https://evil.example.com/pay'), false);
  assert.equal(isSafeStripeCheckoutUrl('javascript:alert(1)'), false);
});

test('verifyStripeWebhookSignature validates authentic signatures and rejects tampering or stale timestamps', async () => {
  const secret = 'whsec_test_local_unit_secret_only';
  const body = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
  const nowSec = 1796670000;
  const sigHex = crypto
    .createHmac('sha256', secret)
    .update(`${nowSec}.${body}`)
    .digest('hex');
  const header = `t=${nowSec},v1=${sigHex}`;

  assert.equal(
    await verifyStripeWebhookSignature({
      rawBody: body,
      signatureHeader: header,
      webhookSecret: secret,
      nowSeconds: nowSec + 30,
    }),
    true,
  );

  // Tampered payload rejected
  assert.equal(
    await verifyStripeWebhookSignature({
      rawBody: body + ' ',
      signatureHeader: header,
      webhookSecret: secret,
      nowSeconds: nowSec + 30,
    }),
    false,
  );

  // Stale timestamp (> 300s) rejected
  assert.equal(
    await verifyStripeWebhookSignature({
      rawBody: body,
      signatureHeader: header,
      webhookSecret: secret,
      nowSeconds: nowSec + 500,
    }),
    false,
  );

  // Wrong secret rejected
  assert.equal(
    await verifyStripeWebhookSignature({
      rawBody: body,
      signatureHeader: header,
      webhookSecret: 'whsec_wrong_secret',
      nowSeconds: nowSec + 30,
    }),
    false,
  );
});
