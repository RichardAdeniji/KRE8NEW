/**
 * Ensures shipping Prisma models exist in schema.prisma before `prisma generate`.
 * Safe to run repeatedly. Does not truncate the schema.
 */
const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
const appendPath = path.join(__dirname, '..', 'prisma', 'shipping.models.append.prisma');

function main() {
  if (!fs.existsSync(schemaPath)) {
    console.warn('[ensure-shipping-schema] schema.prisma missing — skip');
    return;
  }
  let schema = fs.readFileSync(schemaPath, 'utf8');
  if (schema.includes('model ShippingPackagePreset')) {
    console.log('[ensure-shipping-schema] shipping models already present');
    return;
  }
  if (!fs.existsSync(appendPath)) {
    console.warn('[ensure-shipping-schema] shipping.models.append.prisma missing — skip');
    return;
  }

  if (!schema.includes('shippingAddresses')) {
    const userNeedle = /dropInteractions\s+DropInteraction\[\]\s*\n\s*@@map\("users"\)/;
    if (userNeedle.test(schema)) {
      schema = schema.replace(
        userNeedle,
        `dropInteractions   DropInteraction[]\n  shippingAddresses  ShippingAddress[]\n  physicalOrders     PhysicalOrder[]    @relation("PhysicalOrderBuyer")\n  shippingQuotes     ShippingQuote[]\n\n  @@map("users")`
      );
    } else {
      console.warn('[ensure-shipping-schema] could not patch User relations');
    }
  }

  if (!schema.includes('physicalOrders  PhysicalOrder[]') && !schema.includes('physicalOrders PhysicalOrder[]')) {
    const dropNeedle = /engagementStats\s+DropEngagementStats\?\s*\n\s*@@index\(\[creatorId\]\)/;
    if (dropNeedle.test(schema)) {
      schema = schema.replace(
        dropNeedle,
        `engagementStats DropEngagementStats?\n  physicalOrders  PhysicalOrder[]\n  shippingQuotes  ShippingQuote[]\n  @@index([creatorId])`
      );
    } else {
      console.warn('[ensure-shipping-schema] could not patch Drop relations');
    }
  }

  const append = fs.readFileSync(appendPath, 'utf8');
  schema = schema.replace(/\s*$/, '\n') + append.replace(/^\s*/, '\n');
  fs.writeFileSync(schemaPath, schema);
  console.log('[ensure-shipping-schema] appended shipping models to schema.prisma');
}

main();
