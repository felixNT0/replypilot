import { markFirstResponse } from "./sla.util";

describe("markFirstResponse", () => {
  const makeDb = (conv: any, slaMinutes = 15) => ({
    conversation: {
      findUnique: jest.fn().mockResolvedValue(conv),
      update: jest.fn().mockResolvedValue({}),
    },
    business: {
      findUnique: jest.fn().mockResolvedValue({ slaResponseMinutes: slaMinutes }),
    },
  });

  it("sets firstResponseAt without breach when within SLA", async () => {
    const db = makeDb({
      firstResponseAt: null,
      lastCustomerMessageAt: new Date(Date.now() - 5 * 60_000), // 5 min ago
      businessId: "b1",
    });
    await markFirstResponse(db as any, "c1");
    expect(db.conversation.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ firstResponseAt: expect.any(Date) }),
      }),
    );
    const data = db.conversation.update.mock.calls[0][0].data;
    expect(data.slaBreachedAt).toBeUndefined();
  });

  it("flags slaBreachedAt when response exceeds SLA", async () => {
    const db = makeDb({
      firstResponseAt: null,
      lastCustomerMessageAt: new Date(Date.now() - 20 * 60_000), // 20 min ago
      businessId: "b1",
    });
    await markFirstResponse(db as any, "c1");
    const data = db.conversation.update.mock.calls[0][0].data;
    expect(data.slaBreachedAt).toBeInstanceOf(Date);
  });

  it("does nothing when firstResponseAt already set", async () => {
    const db = makeDb({
      firstResponseAt: new Date(),
      lastCustomerMessageAt: new Date(),
      businessId: "b1",
    });
    await markFirstResponse(db as any, "c1");
    expect(db.conversation.update).not.toHaveBeenCalled();
  });

  it("does nothing when no customer message exists", async () => {
    const db = makeDb({
      firstResponseAt: null,
      lastCustomerMessageAt: null,
      businessId: "b1",
    });
    await markFirstResponse(db as any, "c1");
    expect(db.conversation.update).not.toHaveBeenCalled();
  });
});
