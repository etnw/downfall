// A very small stand-in for the browser's document, for tests of the modules
// that build page elements (boardview.js, render.js, hotseatview.js). It keeps
// a tree of elements with attributes and text and nothing else: no styles, no
// layout, no events. The real page is checked by scripts/screenshot.js.

class FakeNode {
  constructor(document, tagName, namespaceURI) {
    this.ownerDocument = document;
    this.tagName = tagName;
    this.namespaceURI = namespaceURI;
    this.parentNode = null;
    this.childNodes = [];
    this.attributes = {};
    this.style = {};
    this.text = ''; // text nodes only
    this.id = '';
    this.className = '';
    this.hidden = false;
    this.clientWidth = 0;
    this.clientHeight = 0;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }

  get firstChild() {
    return this.childNodes[0] || null;
  }

  appendChild(node) {
    if (node.parentNode) node.parentNode.removeChild(node);
    this.childNodes.push(node);
    node.parentNode = this;
    return node;
  }

  insertBefore(node, before) {
    if (node.parentNode) node.parentNode.removeChild(node);
    const at = this.childNodes.indexOf(before);
    this.childNodes.splice(at < 0 ? this.childNodes.length : at, 0, node);
    node.parentNode = this;
    return node;
  }

  removeChild(node) {
    const at = this.childNodes.indexOf(node);
    if (at < 0) throw new Error('removeChild: not a child');
    this.childNodes.splice(at, 1);
    node.parentNode = null;
    return node;
  }

  get textContent() {
    return this.text + this.childNodes.map((child) => child.textContent).join('');
  }

  set textContent(value) {
    for (const child of this.childNodes) child.parentNode = null;
    this.childNodes = [];
    if (String(value) !== '') this.appendChild(this.ownerDocument.createTextNode(value));
  }
}

export function createFakeDocument() {
  const document = {
    createElement: (name) => new FakeNode(document, name, 'html'),
    createElementNS: (namespace, name) => new FakeNode(document, name, namespace),
    createTextNode: (text) => {
      const node = new FakeNode(document, '#text', null);
      node.text = String(text);
      return node;
    },
  };
  return document;
}

// Every element under a node (the node included), in document order.
export function elements(root) {
  const out = [];
  const walk = (node) => {
    if (node.tagName === '#text') return;
    out.push(node);
    node.childNodes.forEach(walk);
  };
  walk(root);
  return out;
}

// The class of an element, whether set as a property or as an attribute.
export function classOf(node) {
  return node.className || node.attributes.class || '';
}

// Everything a tree holds, as one text: tags, ids, classes, all attributes and
// all text. Elements with the hidden flag are included: hidden is not gone.
export function serialise(root) {
  if (root.tagName === '#text') return root.text;
  const attrs = Object.entries(root.attributes).map(([name, value]) => ' ' + name + '="' + value + '"').join('');
  const id = root.id ? ' id="' + root.id + '"' : '';
  const cls = root.className ? ' class="' + root.className + '"' : '';
  return '<' + root.tagName + id + cls + attrs + (root.hidden ? ' hidden' : '') + '>' + root.childNodes.map(serialise).join('') + '</' + root.tagName + '>';
}
