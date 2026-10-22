import { isValidElement } from "react";

import "./KeyValueTable.css";

function KeyValueTable(props) {
  let formatKey = (key) => {
    return key;
  };
  if (props.boldKeys) {
    formatKey = (key) => {
      return <b>{key}</b>;
    };
  }

  let rows = [];
  if (props.data) {
    for (const [key, value] of Object.entries(props.data)) {
      if (value !== null) {
        // empty strings are included in the table, but null/undefined are not
        let valueStr = value;
        if (!isValidElement(value)) {
          // allow passing JSX as values
          valueStr = String(value);
          if (Array.isArray(value)) {
            valueStr = value.join(", ");
          }
        }

        rows.push(
          <tr key={key}>
            <td>{formatKey(key)}</td>
            <td className="key-value-table__value">{valueStr}</td>
          </tr>
        );
      }
    }
  }

  return (
    <table className="key-value-table f-ui-03" aria-label="key-value table">
      <tbody>{rows}</tbody>
    </table>
  );
}

export default KeyValueTable;
