export const TIME_SLOTS = ['Anytime', '9 AM – 12 PM', '12 PM – 4 PM', '4 PM – 8 PM'];
export const INSTRUCTIONS_MAX = 200;

type Props = {
  fastest: boolean;
  slot: string;
  instructions: string;
  onSlotChange: (slot: string) => void;
  onInstructionsChange: (text: string) => void;
};

export default function DeliveryPreferences({ fastest, slot, instructions, onSlotChange, onInstructionsChange }: Props) {
  return (
    <div className="delivery-preferences">
      {fastest ? (
        <p className="delivery-preferences-note">Fastest delivery arrives as soon as possible, so no time slot is needed.</p>
      ) : (
        <fieldset className="delivery-preferences-slots">
          <legend className="delivery-preferences-title">Preferred time slot</legend>
          {TIME_SLOTS.map((item) => (
            <label key={item} className="delivery-preferences-slot">
              <input type="radio" name="delivery-time-slot" checked={slot === item} onChange={() => onSlotChange(item)} />
              <span>{item}</span>
            </label>
          ))}
        </fieldset>
      )}
      <label className="delivery-preferences-instructions">
        <span className="delivery-preferences-title">Delivery instructions (optional)</span>
        <textarea
          className="delivery-preferences-textarea"
          rows={3}
          maxLength={INSTRUCTIONS_MAX}
          placeholder="e.g. Leave at the gate, call before arriving"
          value={instructions}
          onChange={(e) => onInstructionsChange(e.target.value)}
        />
        <small>{instructions.length}/{INSTRUCTIONS_MAX}</small>
      </label>
    </div>
  );
}
