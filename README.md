# ScreenConnect Expression Builder

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black) ![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

A static, dependency-free web page for building and editing ConnectWise ScreenConnect (Control) **subgroup expressions** and **session filters** with a visual rule editor instead of hand-writing nested `IIF(...)` chains.

## Features

- Subgroup expression builder: ordered rules (first match wins), each with ANY/ALL conditions, a default subgroup name, and multiple comma-separated nesting levels
- Session filter builder: AND/OR list of conditions with a raw-condition escape hatch for things like `$OTHEROR` or `LEN(Code) > 0`
- Import an existing expression, edit it in the GUI, and copy the regenerated version
- Friendly operators (contains, starts with, ends with, IN) that emit correct `LIKE` wildcards and quoting
- Live syntax check on the generated output
- Reference tab with properties, operators, variables, functions, and examples
- Work in progress is saved in the browser (localStorage)

## Tech Stack

Plain HTML, CSS, and JavaScript. No build step, no dependencies.

## Prerequisites

Any modern browser. Node.js only if you want to run the tests.

## Installation

Clone the repo and open `index.html`, or publish it with GitHub Pages (Settings > Pages > deploy from the `main` branch root).

## Usage

1. Open the page and pick the Subgroup Expressions or Session Filter tab.
2. Either paste an existing expression and click "Load into builder", or add rules from scratch.
3. Copy the generated expression into ScreenConnect (Session Group > Subgroup Expressions or Session Filter).

Anything the builder cannot represent (functions, arithmetic, nested mixed AND/OR) is kept as a raw text condition so imports never lose information.

## Configuration

None. Property and operator lists live at the top of `sc-expr.js`.

## Testing

```
node test.js
```

Round-trips the reference examples through import and emit.

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'Add your feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

Keep it dependency-free: plain HTML, CSS, and JavaScript with no build step.

## License

This project is licensed under the MIT License, see the [LICENSE](LICENSE) file for details.
