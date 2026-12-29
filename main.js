/*! Built from main.ts using npm run build.

@lezer/common
MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

@lezer/highlight
MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

@lezer/markdown
MIT License

Copyright (C) 2020 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => CopyBoxPlugin,
  positionPastBox: () => positionPastBox
});
module.exports = __toCommonJS(main_exports);
var import_language = require("@codemirror/language");
var import_state = require("@codemirror/state");
var import_view2 = require("@codemirror/view");

// node_modules/@lezer/common/dist/index.js
var DefaultBufferLength = 1024;
var nextPropID = 0;
var Range = class {
  constructor(from, to) {
    this.from = from;
    this.to = to;
  }
};
var NodeProp = class {
  /**
  Create a new node prop type.
  */
  constructor(config = {}) {
    this.id = nextPropID++;
    this.perNode = !!config.perNode;
    this.deserialize = config.deserialize || (() => {
      throw new Error("This node type doesn't define a deserialize function");
    });
    this.combine = config.combine || null;
  }
  /**
  This is meant to be used with
  [`NodeSet.extend`](#common.NodeSet.extend) or
  [`LRParser.configure`](#lr.ParserConfig.props) to compute
  prop values for each node type in the set. Takes a [match
  object](#common.NodeType^match) or function that returns undefined
  if the node type doesn't get this prop, and the prop's value if
  it does.
  */
  add(match) {
    if (this.perNode)
      throw new RangeError("Can't add per-node props to node types");
    if (typeof match != "function")
      match = NodeType.match(match);
    return (type) => {
      let result = match(type);
      return result === void 0 ? null : [this, result];
    };
  }
};
NodeProp.closedBy = new NodeProp({ deserialize: (str) => str.split(" ") });
NodeProp.openedBy = new NodeProp({ deserialize: (str) => str.split(" ") });
NodeProp.group = new NodeProp({ deserialize: (str) => str.split(" ") });
NodeProp.isolate = new NodeProp({ deserialize: (value) => {
  if (value && value != "rtl" && value != "ltr" && value != "auto")
    throw new RangeError("Invalid value for isolate: " + value);
  return value || "auto";
} });
NodeProp.contextHash = new NodeProp({ perNode: true });
NodeProp.lookAhead = new NodeProp({ perNode: true });
NodeProp.mounted = new NodeProp({ perNode: true });
var MountedTree = class {
  constructor(tree, overlay, parser2, bracketed = false) {
    this.tree = tree;
    this.overlay = overlay;
    this.parser = parser2;
    this.bracketed = bracketed;
  }
  /**
  @internal
  */
  static get(tree) {
    return tree && tree.props && tree.props[NodeProp.mounted.id];
  }
};
var noProps = /* @__PURE__ */ Object.create(null);
var NodeType = class _NodeType {
  /**
  @internal
  */
  constructor(name2, props, id, flags = 0) {
    this.name = name2;
    this.props = props;
    this.id = id;
    this.flags = flags;
  }
  /**
  Define a node type.
  */
  static define(spec) {
    let props = spec.props && spec.props.length ? /* @__PURE__ */ Object.create(null) : noProps;
    let flags = (spec.top ? 1 : 0) | (spec.skipped ? 2 : 0) | (spec.error ? 4 : 0) | (spec.name == null ? 8 : 0);
    let type = new _NodeType(spec.name || "", props, spec.id, flags);
    if (spec.props)
      for (let src of spec.props) {
        if (!Array.isArray(src))
          src = src(type);
        if (src) {
          if (src[0].perNode)
            throw new RangeError("Can't store a per-node prop on a node type");
          props[src[0].id] = src[1];
        }
      }
    return type;
  }
  /**
  Retrieves a node prop for this type. Will return `undefined` if
  the prop isn't present on this node.
  */
  prop(prop) {
    return this.props[prop.id];
  }
  /**
  True when this is the top node of a grammar.
  */
  get isTop() {
    return (this.flags & 1) > 0;
  }
  /**
  True when this node is produced by a skip rule.
  */
  get isSkipped() {
    return (this.flags & 2) > 0;
  }
  /**
  Indicates whether this is an error node.
  */
  get isError() {
    return (this.flags & 4) > 0;
  }
  /**
  When true, this node type doesn't correspond to a user-declared
  named node, for example because it is used to cache repetition.
  */
  get isAnonymous() {
    return (this.flags & 8) > 0;
  }
  /**
  Returns true when this node's name or one of its
  [groups](#common.NodeProp^group) matches the given string.
  */
  is(name2) {
    if (typeof name2 == "string") {
      if (this.name == name2)
        return true;
      let group = this.prop(NodeProp.group);
      return group ? group.indexOf(name2) > -1 : false;
    }
    return this.id == name2;
  }
  /**
  Create a function from node types to arbitrary values by
  specifying an object whose property names are node or
  [group](#common.NodeProp^group) names. Often useful with
  [`NodeProp.add`](#common.NodeProp.add). You can put multiple
  names, separated by spaces, in a single property name to map
  multiple node names to a single value.
  */
  static match(map) {
    let direct = /* @__PURE__ */ Object.create(null);
    for (let prop in map)
      for (let name2 of prop.split(" "))
        direct[name2] = map[prop];
    return (node) => {
      for (let groups = node.prop(NodeProp.group), i = -1; i < (groups ? groups.length : 0); i++) {
        let found = direct[i < 0 ? node.name : groups[i]];
        if (found)
          return found;
      }
    };
  }
};
NodeType.none = new NodeType(
  "",
  /* @__PURE__ */ Object.create(null),
  0,
  8
  /* NodeFlag.Anonymous */
);
var NodeSet = class _NodeSet {
  /**
  Create a set with the given types. The `id` property of each
  type should correspond to its position within the array.
  */
  constructor(types) {
    this.types = types;
    for (let i = 0; i < types.length; i++)
      if (types[i].id != i)
        throw new RangeError("Node type ids should correspond to array positions when creating a node set");
  }
  /**
  Create a copy of this set with some node properties added. The
  arguments to this method can be created with
  [`NodeProp.add`](#common.NodeProp.add).
  */
  extend(...props) {
    let newTypes = [];
    for (let type of this.types) {
      let newProps = null;
      for (let source of props) {
        let add = source(type);
        if (add) {
          if (!newProps)
            newProps = Object.assign({}, type.props);
          let value = add[1], prop = add[0];
          if (prop.combine && prop.id in newProps)
            value = prop.combine(newProps[prop.id], value);
          newProps[prop.id] = value;
        }
      }
      newTypes.push(newProps ? new NodeType(type.name, newProps, type.id, type.flags) : type);
    }
    return new _NodeSet(newTypes);
  }
};
var CachedNode = /* @__PURE__ */ new WeakMap();
var CachedInnerNode = /* @__PURE__ */ new WeakMap();
var IterMode;
(function(IterMode2) {
  IterMode2[IterMode2["ExcludeBuffers"] = 1] = "ExcludeBuffers";
  IterMode2[IterMode2["IncludeAnonymous"] = 2] = "IncludeAnonymous";
  IterMode2[IterMode2["IgnoreMounts"] = 4] = "IgnoreMounts";
  IterMode2[IterMode2["IgnoreOverlays"] = 8] = "IgnoreOverlays";
  IterMode2[IterMode2["EnterBracketed"] = 16] = "EnterBracketed";
})(IterMode || (IterMode = {}));
var Tree = class _Tree {
  /**
  Construct a new tree. See also [`Tree.build`](#common.Tree^build).
  */
  constructor(type, children, positions, length, props) {
    this.type = type;
    this.children = children;
    this.positions = positions;
    this.length = length;
    this.props = null;
    if (props && props.length) {
      this.props = /* @__PURE__ */ Object.create(null);
      for (let [prop, value] of props)
        this.props[typeof prop == "number" ? prop : prop.id] = value;
    }
  }
  /**
  @internal
  */
  toString() {
    let mounted = MountedTree.get(this);
    if (mounted && !mounted.overlay)
      return mounted.tree.toString();
    let children = "";
    for (let ch of this.children) {
      let str = ch.toString();
      if (str) {
        if (children)
          children += ",";
        children += str;
      }
    }
    return !this.type.name ? children : (/\W/.test(this.type.name) && !this.type.isError ? JSON.stringify(this.type.name) : this.type.name) + (children.length ? "(" + children + ")" : "");
  }
  /**
  Get a [tree cursor](#common.TreeCursor) positioned at the top of
  the tree. Mode can be used to [control](#common.IterMode) which
  nodes the cursor visits.
  */
  cursor(mode = 0) {
    return new TreeCursor(this.topNode, mode);
  }
  /**
  Get a [tree cursor](#common.TreeCursor) pointing into this tree
  at the given position and side (see
  [`moveTo`](#common.TreeCursor.moveTo).
  */
  cursorAt(pos, side = 0, mode = 0) {
    let scope = CachedNode.get(this) || this.topNode;
    let cursor = new TreeCursor(scope);
    cursor.moveTo(pos, side);
    CachedNode.set(this, cursor._tree);
    return cursor;
  }
  /**
  Get a [syntax node](#common.SyntaxNode) object for the top of the
  tree.
  */
  get topNode() {
    return new TreeNode(this, 0, 0, null);
  }
  /**
  Get the [syntax node](#common.SyntaxNode) at the given position.
  If `side` is -1, this will move into nodes that end at the
  position. If 1, it'll move into nodes that start at the
  position. With 0, it'll only enter nodes that cover the position
  from both sides.
  
  Note that this will not enter
  [overlays](#common.MountedTree.overlay), and you often want
  [`resolveInner`](#common.Tree.resolveInner) instead.
  */
  resolve(pos, side = 0) {
    let node = resolveNode(CachedNode.get(this) || this.topNode, pos, side, false);
    CachedNode.set(this, node);
    return node;
  }
  /**
  Like [`resolve`](#common.Tree.resolve), but will enter
  [overlaid](#common.MountedTree.overlay) nodes, producing a syntax node
  pointing into the innermost overlaid tree at the given position
  (with parent links going through all parent structure, including
  the host trees).
  */
  resolveInner(pos, side = 0) {
    let node = resolveNode(CachedInnerNode.get(this) || this.topNode, pos, side, true);
    CachedInnerNode.set(this, node);
    return node;
  }
  /**
  In some situations, it can be useful to iterate through all
  nodes around a position, including those in overlays that don't
  directly cover the position. This method gives you an iterator
  that will produce all nodes, from small to big, around the given
  position.
  */
  resolveStack(pos, side = 0) {
    return stackIterator(this, pos, side);
  }
  /**
  Iterate over the tree and its children, calling `enter` for any
  node that touches the `from`/`to` region (if given) before
  running over such a node's children, and `leave` (if given) when
  leaving the node. When `enter` returns `false`, that node will
  not have its children iterated over (or `leave` called).
  */
  iterate(spec) {
    let { enter, leave, from = 0, to = this.length } = spec;
    let mode = spec.mode || 0, anon = (mode & IterMode.IncludeAnonymous) > 0;
    for (let c = this.cursor(mode | IterMode.IncludeAnonymous); ; ) {
      let entered = false;
      if (c.from <= to && c.to >= from && (!anon && c.type.isAnonymous || enter(c) !== false)) {
        if (c.firstChild())
          continue;
        entered = true;
      }
      for (; ; ) {
        if (entered && leave && (anon || !c.type.isAnonymous))
          leave(c);
        if (c.nextSibling())
          break;
        if (!c.parent())
          return;
        entered = true;
      }
    }
  }
  /**
  Get the value of the given [node prop](#common.NodeProp) for this
  node. Works with both per-node and per-type props.
  */
  prop(prop) {
    return !prop.perNode ? this.type.prop(prop) : this.props ? this.props[prop.id] : void 0;
  }
  /**
  Returns the node's [per-node props](#common.NodeProp.perNode) in a
  format that can be passed to the [`Tree`](#common.Tree)
  constructor.
  */
  get propValues() {
    let result = [];
    if (this.props)
      for (let id in this.props)
        result.push([+id, this.props[id]]);
    return result;
  }
  /**
  Balance the direct children of this tree, producing a copy of
  which may have children grouped into subtrees with type
  [`NodeType.none`](#common.NodeType^none).
  */
  balance(config = {}) {
    return this.children.length <= 8 ? this : balanceRange(NodeType.none, this.children, this.positions, 0, this.children.length, 0, this.length, (children, positions, length) => new _Tree(this.type, children, positions, length, this.propValues), config.makeTree || ((children, positions, length) => new _Tree(NodeType.none, children, positions, length)));
  }
  /**
  Build a tree from a postfix-ordered buffer of node information,
  or a cursor over such a buffer.
  */
  static build(data) {
    return buildTree(data);
  }
};
Tree.empty = new Tree(NodeType.none, [], [], 0);
var FlatBufferCursor = class _FlatBufferCursor {
  constructor(buffer, index) {
    this.buffer = buffer;
    this.index = index;
  }
  get id() {
    return this.buffer[this.index - 4];
  }
  get start() {
    return this.buffer[this.index - 3];
  }
  get end() {
    return this.buffer[this.index - 2];
  }
  get size() {
    return this.buffer[this.index - 1];
  }
  get pos() {
    return this.index;
  }
  next() {
    this.index -= 4;
  }
  fork() {
    return new _FlatBufferCursor(this.buffer, this.index);
  }
};
var TreeBuffer = class _TreeBuffer {
  /**
  Create a tree buffer.
  */
  constructor(buffer, length, set) {
    this.buffer = buffer;
    this.length = length;
    this.set = set;
  }
  /**
  @internal
  */
  get type() {
    return NodeType.none;
  }
  /**
  @internal
  */
  toString() {
    let result = [];
    for (let index = 0; index < this.buffer.length; ) {
      result.push(this.childString(index));
      index = this.buffer[index + 3];
    }
    return result.join(",");
  }
  /**
  @internal
  */
  childString(index) {
    let id = this.buffer[index], endIndex = this.buffer[index + 3];
    let type = this.set.types[id], result = type.name;
    if (/\W/.test(result) && !type.isError)
      result = JSON.stringify(result);
    index += 4;
    if (endIndex == index)
      return result;
    let children = [];
    while (index < endIndex) {
      children.push(this.childString(index));
      index = this.buffer[index + 3];
    }
    return result + "(" + children.join(",") + ")";
  }
  /**
  @internal
  */
  findChild(startIndex, endIndex, dir, pos, side) {
    let { buffer } = this, pick = -1;
    for (let i = startIndex; i != endIndex; i = buffer[i + 3]) {
      if (checkSide(side, pos, buffer[i + 1], buffer[i + 2])) {
        pick = i;
        if (dir > 0)
          break;
      }
    }
    return pick;
  }
  /**
  @internal
  */
  slice(startI, endI, from) {
    let b = this.buffer;
    let copy = new Uint16Array(endI - startI), len = 0;
    for (let i = startI, j = 0; i < endI; ) {
      copy[j++] = b[i++];
      copy[j++] = b[i++] - from;
      let to = copy[j++] = b[i++] - from;
      copy[j++] = b[i++] - startI;
      len = Math.max(len, to);
    }
    return new _TreeBuffer(copy, len, this.set);
  }
};
function checkSide(side, pos, from, to) {
  switch (side) {
    case -2:
      return from < pos;
    case -1:
      return to >= pos && from < pos;
    case 0:
      return from < pos && to > pos;
    case 1:
      return from <= pos && to > pos;
    case 2:
      return to > pos;
    case 4:
      return true;
  }
}
function resolveNode(node, pos, side, overlays) {
  var _a;
  while (node.from == node.to || (side < 1 ? node.from >= pos : node.from > pos) || (side > -1 ? node.to <= pos : node.to < pos)) {
    let parent = !overlays && node instanceof TreeNode && node.index < 0 ? null : node.parent;
    if (!parent)
      return node;
    node = parent;
  }
  let mode = overlays ? 0 : IterMode.IgnoreOverlays;
  if (overlays)
    for (let scan = node, parent = scan.parent; parent; scan = parent, parent = scan.parent) {
      if (scan instanceof TreeNode && scan.index < 0 && ((_a = parent.enter(pos, side, mode)) === null || _a === void 0 ? void 0 : _a.from) != scan.from)
        node = parent;
    }
  for (; ; ) {
    let inner = node.enter(pos, side, mode);
    if (!inner)
      return node;
    node = inner;
  }
}
var BaseNode = class {
  cursor(mode = 0) {
    return new TreeCursor(this, mode);
  }
  getChild(type, before = null, after = null) {
    let r = getChildren(this, type, before, after);
    return r.length ? r[0] : null;
  }
  getChildren(type, before = null, after = null) {
    return getChildren(this, type, before, after);
  }
  resolve(pos, side = 0) {
    return resolveNode(this, pos, side, false);
  }
  resolveInner(pos, side = 0) {
    return resolveNode(this, pos, side, true);
  }
  matchContext(context) {
    return matchNodeContext(this.parent, context);
  }
  enterUnfinishedNodesBefore(pos) {
    let scan = this.childBefore(pos), node = this;
    while (scan) {
      let last = scan.lastChild;
      if (!last || last.to != scan.to)
        break;
      if (last.type.isError && last.from == last.to) {
        node = scan;
        scan = last.prevSibling;
      } else {
        scan = last;
      }
    }
    return node;
  }
  get node() {
    return this;
  }
  get next() {
    return this.parent;
  }
};
var TreeNode = class _TreeNode extends BaseNode {
  constructor(_tree, from, index, _parent) {
    super();
    this._tree = _tree;
    this.from = from;
    this.index = index;
    this._parent = _parent;
  }
  get type() {
    return this._tree.type;
  }
  get name() {
    return this._tree.type.name;
  }
  get to() {
    return this.from + this._tree.length;
  }
  nextChild(i, dir, pos, side, mode = 0) {
    for (let parent = this; ; ) {
      for (let { children, positions } = parent._tree, e = dir > 0 ? children.length : -1; i != e; i += dir) {
        let next = children[i], start = positions[i] + parent.from, mounted;
        if (!(mode & IterMode.EnterBracketed && next instanceof Tree && (mounted = MountedTree.get(next)) && !mounted.overlay && mounted.bracketed && pos >= start && pos <= start + next.length) && !checkSide(side, pos, start, start + next.length))
          continue;
        if (next instanceof TreeBuffer) {
          if (mode & IterMode.ExcludeBuffers)
            continue;
          let index = next.findChild(0, next.buffer.length, dir, pos - start, side);
          if (index > -1)
            return new BufferNode(new BufferContext(parent, next, i, start), null, index);
        } else if (mode & IterMode.IncludeAnonymous || (!next.type.isAnonymous || hasChild(next))) {
          let mounted2;
          if (!(mode & IterMode.IgnoreMounts) && (mounted2 = MountedTree.get(next)) && !mounted2.overlay)
            return new _TreeNode(mounted2.tree, start, i, parent);
          let inner = new _TreeNode(next, start, i, parent);
          return mode & IterMode.IncludeAnonymous || !inner.type.isAnonymous ? inner : inner.nextChild(dir < 0 ? next.children.length - 1 : 0, dir, pos, side, mode);
        }
      }
      if (mode & IterMode.IncludeAnonymous || !parent.type.isAnonymous)
        return null;
      if (parent.index >= 0)
        i = parent.index + dir;
      else
        i = dir < 0 ? -1 : parent._parent._tree.children.length;
      parent = parent._parent;
      if (!parent)
        return null;
    }
  }
  get firstChild() {
    return this.nextChild(
      0,
      1,
      0,
      4
      /* Side.DontCare */
    );
  }
  get lastChild() {
    return this.nextChild(
      this._tree.children.length - 1,
      -1,
      0,
      4
      /* Side.DontCare */
    );
  }
  childAfter(pos) {
    return this.nextChild(
      0,
      1,
      pos,
      2
      /* Side.After */
    );
  }
  childBefore(pos) {
    return this.nextChild(
      this._tree.children.length - 1,
      -1,
      pos,
      -2
      /* Side.Before */
    );
  }
  prop(prop) {
    return this._tree.prop(prop);
  }
  enter(pos, side, mode = 0) {
    let mounted;
    if (!(mode & IterMode.IgnoreOverlays) && (mounted = MountedTree.get(this._tree)) && mounted.overlay) {
      let rPos = pos - this.from, enterBracketed = mode & IterMode.EnterBracketed && mounted.bracketed;
      for (let { from, to } of mounted.overlay) {
        if ((side > 0 || enterBracketed ? from <= rPos : from < rPos) && (side < 0 || enterBracketed ? to >= rPos : to > rPos))
          return new _TreeNode(mounted.tree, mounted.overlay[0].from + this.from, -1, this);
      }
    }
    return this.nextChild(0, 1, pos, side, mode);
  }
  nextSignificantParent() {
    let val = this;
    while (val.type.isAnonymous && val._parent)
      val = val._parent;
    return val;
  }
  get parent() {
    return this._parent ? this._parent.nextSignificantParent() : null;
  }
  get nextSibling() {
    return this._parent && this.index >= 0 ? this._parent.nextChild(
      this.index + 1,
      1,
      0,
      4
      /* Side.DontCare */
    ) : null;
  }
  get prevSibling() {
    return this._parent && this.index >= 0 ? this._parent.nextChild(
      this.index - 1,
      -1,
      0,
      4
      /* Side.DontCare */
    ) : null;
  }
  get tree() {
    return this._tree;
  }
  toTree() {
    return this._tree;
  }
  /**
  @internal
  */
  toString() {
    return this._tree.toString();
  }
};
function getChildren(node, type, before, after) {
  let cur = node.cursor(), result = [];
  if (!cur.firstChild())
    return result;
  if (before != null)
    for (let found = false; !found; ) {
      found = cur.type.is(before);
      if (!cur.nextSibling())
        return result;
    }
  for (; ; ) {
    if (after != null && cur.type.is(after))
      return result;
    if (cur.type.is(type))
      result.push(cur.node);
    if (!cur.nextSibling())
      return after == null ? result : [];
  }
}
function matchNodeContext(node, context, i = context.length - 1) {
  for (let p = node; i >= 0; p = p.parent) {
    if (!p)
      return false;
    if (!p.type.isAnonymous) {
      if (context[i] && context[i] != p.name)
        return false;
      i--;
    }
  }
  return true;
}
var BufferContext = class {
  constructor(parent, buffer, index, start) {
    this.parent = parent;
    this.buffer = buffer;
    this.index = index;
    this.start = start;
  }
};
var BufferNode = class _BufferNode extends BaseNode {
  get name() {
    return this.type.name;
  }
  get from() {
    return this.context.start + this.context.buffer.buffer[this.index + 1];
  }
  get to() {
    return this.context.start + this.context.buffer.buffer[this.index + 2];
  }
  constructor(context, _parent, index) {
    super();
    this.context = context;
    this._parent = _parent;
    this.index = index;
    this.type = context.buffer.set.types[context.buffer.buffer[index]];
  }
  child(dir, pos, side) {
    let { buffer } = this.context;
    let index = buffer.findChild(this.index + 4, buffer.buffer[this.index + 3], dir, pos - this.context.start, side);
    return index < 0 ? null : new _BufferNode(this.context, this, index);
  }
  get firstChild() {
    return this.child(
      1,
      0,
      4
      /* Side.DontCare */
    );
  }
  get lastChild() {
    return this.child(
      -1,
      0,
      4
      /* Side.DontCare */
    );
  }
  childAfter(pos) {
    return this.child(
      1,
      pos,
      2
      /* Side.After */
    );
  }
  childBefore(pos) {
    return this.child(
      -1,
      pos,
      -2
      /* Side.Before */
    );
  }
  prop(prop) {
    return this.type.prop(prop);
  }
  enter(pos, side, mode = 0) {
    if (mode & IterMode.ExcludeBuffers)
      return null;
    let { buffer } = this.context;
    let index = buffer.findChild(this.index + 4, buffer.buffer[this.index + 3], side > 0 ? 1 : -1, pos - this.context.start, side);
    return index < 0 ? null : new _BufferNode(this.context, this, index);
  }
  get parent() {
    return this._parent || this.context.parent.nextSignificantParent();
  }
  externalSibling(dir) {
    return this._parent ? null : this.context.parent.nextChild(
      this.context.index + dir,
      dir,
      0,
      4
      /* Side.DontCare */
    );
  }
  get nextSibling() {
    let { buffer } = this.context;
    let after = buffer.buffer[this.index + 3];
    if (after < (this._parent ? buffer.buffer[this._parent.index + 3] : buffer.buffer.length))
      return new _BufferNode(this.context, this._parent, after);
    return this.externalSibling(1);
  }
  get prevSibling() {
    let { buffer } = this.context;
    let parentStart = this._parent ? this._parent.index + 4 : 0;
    if (this.index == parentStart)
      return this.externalSibling(-1);
    return new _BufferNode(this.context, this._parent, buffer.findChild(
      parentStart,
      this.index,
      -1,
      0,
      4
      /* Side.DontCare */
    ));
  }
  get tree() {
    return null;
  }
  toTree() {
    let children = [], positions = [];
    let { buffer } = this.context;
    let startI = this.index + 4, endI = buffer.buffer[this.index + 3];
    if (endI > startI) {
      let from = buffer.buffer[this.index + 1];
      children.push(buffer.slice(startI, endI, from));
      positions.push(0);
    }
    return new Tree(this.type, children, positions, this.to - this.from);
  }
  /**
  @internal
  */
  toString() {
    return this.context.buffer.childString(this.index);
  }
};
function iterStack(heads) {
  if (!heads.length)
    return null;
  let pick = 0, picked = heads[0];
  for (let i = 1; i < heads.length; i++) {
    let node = heads[i];
    if (node.from > picked.from || node.to < picked.to) {
      picked = node;
      pick = i;
    }
  }
  let next = picked instanceof TreeNode && picked.index < 0 ? null : picked.parent;
  let newHeads = heads.slice();
  if (next)
    newHeads[pick] = next;
  else
    newHeads.splice(pick, 1);
  return new StackIterator(newHeads, picked);
}
var StackIterator = class {
  constructor(heads, node) {
    this.heads = heads;
    this.node = node;
  }
  get next() {
    return iterStack(this.heads);
  }
};
function stackIterator(tree, pos, side) {
  let inner = tree.resolveInner(pos, side), layers = null;
  for (let scan = inner instanceof TreeNode ? inner : inner.context.parent; scan; scan = scan.parent) {
    if (scan.index < 0) {
      let parent = scan.parent;
      (layers || (layers = [inner])).push(parent.resolve(pos, side));
      scan = parent;
    } else {
      let mount = MountedTree.get(scan.tree);
      if (mount && mount.overlay && mount.overlay[0].from <= pos && mount.overlay[mount.overlay.length - 1].to >= pos) {
        let root = new TreeNode(mount.tree, mount.overlay[0].from + scan.from, -1, scan);
        (layers || (layers = [inner])).push(resolveNode(root, pos, side, false));
      }
    }
  }
  return layers ? iterStack(layers) : inner;
}
var TreeCursor = class {
  /**
  Shorthand for `.type.name`.
  */
  get name() {
    return this.type.name;
  }
  /**
  @internal
  */
  constructor(node, mode = 0) {
    this.buffer = null;
    this.stack = [];
    this.index = 0;
    this.bufferNode = null;
    this.mode = mode & ~IterMode.EnterBracketed;
    if (node instanceof TreeNode) {
      this.yieldNode(node);
    } else {
      this._tree = node.context.parent;
      this.buffer = node.context;
      for (let n = node._parent; n; n = n._parent)
        this.stack.unshift(n.index);
      this.bufferNode = node;
      this.yieldBuf(node.index);
    }
  }
  yieldNode(node) {
    if (!node)
      return false;
    this._tree = node;
    this.type = node.type;
    this.from = node.from;
    this.to = node.to;
    return true;
  }
  yieldBuf(index, type) {
    this.index = index;
    let { start, buffer } = this.buffer;
    this.type = type || buffer.set.types[buffer.buffer[index]];
    this.from = start + buffer.buffer[index + 1];
    this.to = start + buffer.buffer[index + 2];
    return true;
  }
  /**
  @internal
  */
  yield(node) {
    if (!node)
      return false;
    if (node instanceof TreeNode) {
      this.buffer = null;
      return this.yieldNode(node);
    }
    this.buffer = node.context;
    return this.yieldBuf(node.index, node.type);
  }
  /**
  @internal
  */
  toString() {
    return this.buffer ? this.buffer.buffer.childString(this.index) : this._tree.toString();
  }
  /**
  @internal
  */
  enterChild(dir, pos, side) {
    if (!this.buffer)
      return this.yield(this._tree.nextChild(dir < 0 ? this._tree._tree.children.length - 1 : 0, dir, pos, side, this.mode));
    let { buffer } = this.buffer;
    let index = buffer.findChild(this.index + 4, buffer.buffer[this.index + 3], dir, pos - this.buffer.start, side);
    if (index < 0)
      return false;
    this.stack.push(this.index);
    return this.yieldBuf(index);
  }
  /**
  Move the cursor to this node's first child. When this returns
  false, the node has no child, and the cursor has not been moved.
  */
  firstChild() {
    return this.enterChild(
      1,
      0,
      4
      /* Side.DontCare */
    );
  }
  /**
  Move the cursor to this node's last child.
  */
  lastChild() {
    return this.enterChild(
      -1,
      0,
      4
      /* Side.DontCare */
    );
  }
  /**
  Move the cursor to the first child that ends after `pos`.
  */
  childAfter(pos) {
    return this.enterChild(
      1,
      pos,
      2
      /* Side.After */
    );
  }
  /**
  Move to the last child that starts before `pos`.
  */
  childBefore(pos) {
    return this.enterChild(
      -1,
      pos,
      -2
      /* Side.Before */
    );
  }
  /**
  Move the cursor to the child around `pos`. If side is -1 the
  child may end at that position, when 1 it may start there. This
  will also enter [overlaid](#common.MountedTree.overlay)
  [mounted](#common.NodeProp^mounted) trees unless `overlays` is
  set to false.
  */
  enter(pos, side, mode = this.mode) {
    if (!this.buffer)
      return this.yield(this._tree.enter(pos, side, mode));
    return mode & IterMode.ExcludeBuffers ? false : this.enterChild(1, pos, side);
  }
  /**
  Move to the node's parent node, if this isn't the top node.
  */
  parent() {
    if (!this.buffer)
      return this.yieldNode(this.mode & IterMode.IncludeAnonymous ? this._tree._parent : this._tree.parent);
    if (this.stack.length)
      return this.yieldBuf(this.stack.pop());
    let parent = this.mode & IterMode.IncludeAnonymous ? this.buffer.parent : this.buffer.parent.nextSignificantParent();
    this.buffer = null;
    return this.yieldNode(parent);
  }
  /**
  @internal
  */
  sibling(dir) {
    if (!this.buffer)
      return !this._tree._parent ? false : this.yield(this._tree.index < 0 ? null : this._tree._parent.nextChild(this._tree.index + dir, dir, 0, 4, this.mode));
    let { buffer } = this.buffer, d = this.stack.length - 1;
    if (dir < 0) {
      let parentStart = d < 0 ? 0 : this.stack[d] + 4;
      if (this.index != parentStart)
        return this.yieldBuf(buffer.findChild(
          parentStart,
          this.index,
          -1,
          0,
          4
          /* Side.DontCare */
        ));
    } else {
      let after = buffer.buffer[this.index + 3];
      if (after < (d < 0 ? buffer.buffer.length : buffer.buffer[this.stack[d] + 3]))
        return this.yieldBuf(after);
    }
    return d < 0 ? this.yield(this.buffer.parent.nextChild(this.buffer.index + dir, dir, 0, 4, this.mode)) : false;
  }
  /**
  Move to this node's next sibling, if any.
  */
  nextSibling() {
    return this.sibling(1);
  }
  /**
  Move to this node's previous sibling, if any.
  */
  prevSibling() {
    return this.sibling(-1);
  }
  atLastNode(dir) {
    let index, parent, { buffer } = this;
    if (buffer) {
      if (dir > 0) {
        if (this.index < buffer.buffer.buffer.length)
          return false;
      } else {
        for (let i = 0; i < this.index; i++)
          if (buffer.buffer.buffer[i + 3] < this.index)
            return false;
      }
      ({ index, parent } = buffer);
    } else {
      ({ index, _parent: parent } = this._tree);
    }
    for (; parent; { index, _parent: parent } = parent) {
      if (index > -1)
        for (let i = index + dir, e = dir < 0 ? -1 : parent._tree.children.length; i != e; i += dir) {
          let child = parent._tree.children[i];
          if (this.mode & IterMode.IncludeAnonymous || child instanceof TreeBuffer || !child.type.isAnonymous || hasChild(child))
            return false;
        }
    }
    return true;
  }
  move(dir, enter) {
    if (enter && this.enterChild(
      dir,
      0,
      4
      /* Side.DontCare */
    ))
      return true;
    for (; ; ) {
      if (this.sibling(dir))
        return true;
      if (this.atLastNode(dir) || !this.parent())
        return false;
    }
  }
  /**
  Move to the next node in a
  [pre-order](https://en.wikipedia.org/wiki/Tree_traversal#Pre-order,_NLR)
  traversal, going from a node to its first child or, if the
  current node is empty or `enter` is false, its next sibling or
  the next sibling of the first parent node that has one.
  */
  next(enter = true) {
    return this.move(1, enter);
  }
  /**
  Move to the next node in a last-to-first pre-order traversal. A
  node is followed by its last child or, if it has none, its
  previous sibling or the previous sibling of the first parent
  node that has one.
  */
  prev(enter = true) {
    return this.move(-1, enter);
  }
  /**
  Move the cursor to the innermost node that covers `pos`. If
  `side` is -1, it will enter nodes that end at `pos`. If it is 1,
  it will enter nodes that start at `pos`.
  */
  moveTo(pos, side = 0) {
    while (this.from == this.to || (side < 1 ? this.from >= pos : this.from > pos) || (side > -1 ? this.to <= pos : this.to < pos))
      if (!this.parent())
        break;
    while (this.enterChild(1, pos, side)) {
    }
    return this;
  }
  /**
  Get a [syntax node](#common.SyntaxNode) at the cursor's current
  position.
  */
  get node() {
    if (!this.buffer)
      return this._tree;
    let cache = this.bufferNode, result = null, depth = 0;
    if (cache && cache.context == this.buffer) {
      scan: for (let index = this.index, d = this.stack.length; d >= 0; ) {
        for (let c = cache; c; c = c._parent)
          if (c.index == index) {
            if (index == this.index)
              return c;
            result = c;
            depth = d + 1;
            break scan;
          }
        index = this.stack[--d];
      }
    }
    for (let i = depth; i < this.stack.length; i++)
      result = new BufferNode(this.buffer, result, this.stack[i]);
    return this.bufferNode = new BufferNode(this.buffer, result, this.index);
  }
  /**
  Get the [tree](#common.Tree) that represents the current node, if
  any. Will return null when the node is in a [tree
  buffer](#common.TreeBuffer).
  */
  get tree() {
    return this.buffer ? null : this._tree._tree;
  }
  /**
  Iterate over the current node and all its descendants, calling
  `enter` when entering a node and `leave`, if given, when leaving
  one. When `enter` returns `false`, any children of that node are
  skipped, and `leave` isn't called for it.
  */
  iterate(enter, leave) {
    for (let depth = 0; ; ) {
      let mustLeave = false;
      if (this.type.isAnonymous || enter(this) !== false) {
        if (this.firstChild()) {
          depth++;
          continue;
        }
        if (!this.type.isAnonymous)
          mustLeave = true;
      }
      for (; ; ) {
        if (mustLeave && leave)
          leave(this);
        mustLeave = this.type.isAnonymous;
        if (!depth)
          return;
        if (this.nextSibling())
          break;
        this.parent();
        depth--;
        mustLeave = true;
      }
    }
  }
  /**
  Test whether the current node matches a given context—a sequence
  of direct parent node names. Empty strings in the context array
  are treated as wildcards.
  */
  matchContext(context) {
    if (!this.buffer)
      return matchNodeContext(this.node.parent, context);
    let { buffer } = this.buffer, { types } = buffer.set;
    for (let i = context.length - 1, d = this.stack.length - 1; i >= 0; d--) {
      if (d < 0)
        return matchNodeContext(this._tree, context, i);
      let type = types[buffer.buffer[this.stack[d]]];
      if (!type.isAnonymous) {
        if (context[i] && context[i] != type.name)
          return false;
        i--;
      }
    }
    return true;
  }
};
function hasChild(tree) {
  return tree.children.some((ch) => ch instanceof TreeBuffer || !ch.type.isAnonymous || hasChild(ch));
}
function buildTree(data) {
  var _a;
  let { buffer, nodeSet, maxBufferLength = DefaultBufferLength, reused = [], minRepeatType = nodeSet.types.length } = data;
  let cursor = Array.isArray(buffer) ? new FlatBufferCursor(buffer, buffer.length) : buffer;
  let types = nodeSet.types;
  let contextHash = 0, lookAhead = 0;
  function takeNode(parentStart, minPos, children2, positions2, inRepeat, depth) {
    let { id, start, end, size } = cursor;
    if (size < 0) {
      cursor.next();
      if (size == -1) {
        let node2 = reused[id];
        children2.push(node2);
        positions2.push(start - parentStart);
        return;
      } else if (size == -3) {
        contextHash = id;
        return;
      } else if (size == -4) {
        lookAhead = id;
        return;
      } else {
        throw new RangeError(`Unrecognized record size: ${size}`);
      }
    }
    let type = types[id], node, buffer2;
    let startPos = start - parentStart;
    if (end - start <= maxBufferLength && (buffer2 = findBufferSize(cursor.pos - minPos, inRepeat))) {
      let data2 = new Uint16Array(buffer2.size - buffer2.skip);
      let endPos = cursor.pos - buffer2.size, index = data2.length;
      while (cursor.pos > endPos)
        index = copyToBuffer(buffer2.start, data2, index);
      node = new TreeBuffer(data2, end - buffer2.start, nodeSet);
      startPos = buffer2.start - parentStart;
    } else {
      let lookAheadAtStart = lookAhead, contextAtStart = contextHash;
      let endPos = cursor.pos - size;
      cursor.next();
      let localChildren = [], localPositions = [];
      let localInRepeat = id >= minRepeatType ? id : -1;
      let lastGroup = 0, lastEnd = end, groupLookAhead = lookAheadAtStart;
      while (cursor.pos > endPos) {
        if (localInRepeat >= 0 && cursor.id == localInRepeat && cursor.size >= 0) {
          if (cursor.end <= lastEnd - maxBufferLength) {
            makeRepeatLeaf(localChildren, localPositions, start, lastGroup, cursor.end, lastEnd, localInRepeat, groupLookAhead, contextHash);
            lastGroup = localChildren.length;
            lastEnd = cursor.end;
            groupLookAhead = lookAhead;
          }
          cursor.next();
        } else if (depth > 2500) {
          takeFlatNode(start, endPos, localChildren, localPositions);
        } else {
          if (localInRepeat >= 0 && cursor.size == -1 && reused[cursor.id].type == nodeSet.types[localInRepeat]) {
            if (lastGroup < localChildren.length)
              makeRepeatLeaf(localChildren, localPositions, start, lastGroup, cursor.end, lastEnd, localInRepeat, groupLookAhead, contextHash);
            lastGroup = localChildren.length + 1;
            lastEnd = cursor.start;
            groupLookAhead = lookAhead;
          }
          takeNode(start, endPos, localChildren, localPositions, localInRepeat, depth + 1);
        }
      }
      if (localInRepeat >= 0 && lastGroup > 0 && lastGroup < localChildren.length)
        makeRepeatLeaf(localChildren, localPositions, start, lastGroup, start, lastEnd, localInRepeat, groupLookAhead, contextHash);
      localChildren.reverse();
      localPositions.reverse();
      if (localInRepeat > -1 && lastGroup > 0) {
        let make = makeBalanced(type);
        node = balanceRange(type, localChildren, localPositions, 0, localChildren.length, 0, end - start, make, make);
      } else {
        node = makeTree(type, localChildren, localPositions, end - start, lookAheadAtStart - end, contextAtStart);
      }
    }
    children2.push(node);
    positions2.push(startPos);
  }
  function takeFlatNode(parentStart, minPos, children2, positions2) {
    let nodes = [];
    let nodeCount = 0, stopAt = -1;
    while (cursor.pos > minPos) {
      let { id, start, end, size } = cursor;
      if (size > 4) {
        cursor.next();
      } else if (stopAt > -1 && start < stopAt) {
        break;
      } else {
        if (stopAt < 0)
          stopAt = end - maxBufferLength;
        nodes.push(id, start, end);
        nodeCount++;
        cursor.next();
      }
    }
    if (nodeCount) {
      let buffer2 = new Uint16Array(nodeCount * 4);
      let start = nodes[nodes.length - 2];
      for (let i = nodes.length - 3, j = 0; i >= 0; i -= 3) {
        buffer2[j++] = nodes[i];
        buffer2[j++] = nodes[i + 1] - start;
        buffer2[j++] = nodes[i + 2] - start;
        buffer2[j++] = j;
      }
      children2.push(new TreeBuffer(buffer2, nodes[2] - start, nodeSet));
      positions2.push(start - parentStart);
    }
  }
  function makeBalanced(type) {
    return (children2, positions2, length2) => {
      var _a2;
      let lookAhead2 = 0, lastI = children2.length - 1, last, lookAheadProp;
      if (lastI >= 0 && (last = children2[lastI]) instanceof Tree) {
        if (!lastI && last.type == type && last.length == length2)
          return last;
        if (lookAheadProp = last.prop(NodeProp.lookAhead))
          lookAhead2 = positions2[lastI] + last.length + lookAheadProp - length2;
      }
      let contextHash2 = 0;
      for (let i = 0; i < children2.length; i++)
        if (children2[i] instanceof Tree) {
          contextHash2 = (_a2 = children2[i].prop(NodeProp.contextHash)) !== null && _a2 !== void 0 ? _a2 : 0;
          break;
        }
      return makeTree(type, children2, positions2, length2, lookAhead2, contextHash2);
    };
  }
  function makeRepeatLeaf(children2, positions2, base, i, from, to, type, lookAhead2, contextHash2) {
    let localChildren = [], localPositions = [];
    while (children2.length > i) {
      localChildren.push(children2.pop());
      localPositions.push(positions2.pop() + base - from);
    }
    children2.push(makeTree(nodeSet.types[type], localChildren, localPositions, to - from, lookAhead2 - to, contextHash2));
    positions2.push(from - base);
  }
  function makeTree(type, children2, positions2, length2, lookAhead2, contextHash2, props) {
    if (contextHash2) {
      let pair = [NodeProp.contextHash, contextHash2];
      props = props ? [pair].concat(props) : [pair];
    }
    if (lookAhead2 > 25) {
      let pair = [NodeProp.lookAhead, lookAhead2];
      props = props ? [pair].concat(props) : [pair];
    }
    return new Tree(type, children2, positions2, length2, props);
  }
  function findBufferSize(maxSize, inRepeat) {
    let fork = cursor.fork();
    let size = 0, start = 0, skip = 0, minStart = fork.end - maxBufferLength;
    let result = { size: 0, start: 0, skip: 0 };
    scan: for (let minPos = fork.pos - maxSize; fork.pos > minPos; ) {
      let nodeSize2 = fork.size;
      if (fork.id == inRepeat && nodeSize2 >= 0) {
        result.size = size;
        result.start = start;
        result.skip = skip;
        skip += 4;
        size += 4;
        fork.next();
        continue;
      }
      let startPos = fork.pos - nodeSize2;
      if (nodeSize2 < 0 || startPos < minPos || fork.start < minStart)
        break;
      let localSkipped = fork.id >= minRepeatType ? 4 : 0;
      let nodeStart = fork.start;
      fork.next();
      while (fork.pos > startPos) {
        if (fork.size < 0) {
          if (fork.size == -3 || fork.size == -4)
            localSkipped += 4;
          else
            break scan;
        } else if (fork.id >= minRepeatType) {
          localSkipped += 4;
        }
        fork.next();
      }
      start = nodeStart;
      size += nodeSize2;
      skip += localSkipped;
    }
    if (inRepeat < 0 || size == maxSize) {
      result.size = size;
      result.start = start;
      result.skip = skip;
    }
    return result.size > 4 ? result : void 0;
  }
  function copyToBuffer(bufferStart, buffer2, index) {
    let { id, start, end, size } = cursor;
    cursor.next();
    if (size >= 0 && id < minRepeatType) {
      let startIndex = index;
      if (size > 4) {
        let endPos = cursor.pos - (size - 4);
        while (cursor.pos > endPos)
          index = copyToBuffer(bufferStart, buffer2, index);
      }
      buffer2[--index] = startIndex;
      buffer2[--index] = end - bufferStart;
      buffer2[--index] = start - bufferStart;
      buffer2[--index] = id;
    } else if (size == -3) {
      contextHash = id;
    } else if (size == -4) {
      lookAhead = id;
    }
    return index;
  }
  let children = [], positions = [];
  while (cursor.pos > 0)
    takeNode(data.start || 0, data.bufferStart || 0, children, positions, -1, 0);
  let length = (_a = data.length) !== null && _a !== void 0 ? _a : children.length ? positions[0] + children[0].length : 0;
  return new Tree(types[data.topID], children.reverse(), positions.reverse(), length);
}
var nodeSizeCache = /* @__PURE__ */ new WeakMap();
function nodeSize(balanceType, node) {
  if (!balanceType.isAnonymous || node instanceof TreeBuffer || node.type != balanceType)
    return 1;
  let size = nodeSizeCache.get(node);
  if (size == null) {
    size = 1;
    for (let child of node.children) {
      if (child.type != balanceType || !(child instanceof Tree)) {
        size = 1;
        break;
      }
      size += nodeSize(balanceType, child);
    }
    nodeSizeCache.set(node, size);
  }
  return size;
}
function balanceRange(balanceType, children, positions, from, to, start, length, mkTop, mkTree) {
  let total = 0;
  for (let i = from; i < to; i++)
    total += nodeSize(balanceType, children[i]);
  let maxChild = Math.ceil(
    total * 1.5 / 8
    /* Balance.BranchFactor */
  );
  let localChildren = [], localPositions = [];
  function divide(children2, positions2, from2, to2, offset) {
    for (let i = from2; i < to2; ) {
      let groupFrom = i, groupStart = positions2[i], groupSize = nodeSize(balanceType, children2[i]);
      i++;
      for (; i < to2; i++) {
        let nextSize = nodeSize(balanceType, children2[i]);
        if (groupSize + nextSize >= maxChild)
          break;
        groupSize += nextSize;
      }
      if (i == groupFrom + 1) {
        if (groupSize > maxChild) {
          let only = children2[groupFrom];
          divide(only.children, only.positions, 0, only.children.length, positions2[groupFrom] + offset);
          continue;
        }
        localChildren.push(children2[groupFrom]);
      } else {
        let length2 = positions2[i - 1] + children2[i - 1].length - groupStart;
        localChildren.push(balanceRange(balanceType, children2, positions2, groupFrom, i, groupStart, length2, null, mkTree));
      }
      localPositions.push(groupStart + offset - start);
    }
  }
  divide(children, positions, from, to, 0);
  return (mkTop || mkTree)(localChildren, localPositions, length);
}
var Parser = class {
  /**
  Start a parse, returning a [partial parse](#common.PartialParse)
  object. [`fragments`](#common.TreeFragment) can be passed in to
  make the parse incremental.
  
  By default, the entire input is parsed. You can pass `ranges`,
  which should be a sorted array of non-empty, non-overlapping
  ranges, to parse only those ranges. The tree returned in that
  case will start at `ranges[0].from`.
  */
  startParse(input, fragments, ranges) {
    if (typeof input == "string")
      input = new StringInput(input);
    ranges = !ranges ? [new Range(0, input.length)] : ranges.length ? ranges.map((r) => new Range(r.from, r.to)) : [new Range(0, 0)];
    return this.createParse(input, fragments || [], ranges);
  }
  /**
  Run a full parse, returning the resulting tree.
  */
  parse(input, fragments, ranges) {
    let parse = this.startParse(input, fragments, ranges);
    for (; ; ) {
      let done = parse.advance();
      if (done)
        return done;
    }
  }
};
var StringInput = class {
  constructor(string2) {
    this.string = string2;
  }
  get length() {
    return this.string.length;
  }
  chunk(from) {
    return this.string.slice(from);
  }
  get lineChunks() {
    return false;
  }
  read(from, to) {
    return this.string.slice(from, to);
  }
};
var stoppedInner = new NodeProp({ perNode: true });

// node_modules/@lezer/highlight/dist/index.js
var nextTagID = 0;
var Tag = class _Tag {
  /**
  @internal
  */
  constructor(name2, set, base, modified) {
    this.name = name2;
    this.set = set;
    this.base = base;
    this.modified = modified;
    this.id = nextTagID++;
  }
  toString() {
    let { name: name2 } = this;
    for (let mod of this.modified)
      if (mod.name)
        name2 = `${mod.name}(${name2})`;
    return name2;
  }
  static define(nameOrParent, parent) {
    let name2 = typeof nameOrParent == "string" ? nameOrParent : "?";
    if (nameOrParent instanceof _Tag)
      parent = nameOrParent;
    if (parent === null || parent === void 0 ? void 0 : parent.base)
      throw new Error("Can not derive from a modified tag");
    let tag = new _Tag(name2, [], null, []);
    tag.set.push(tag);
    if (parent)
      for (let t2 of parent.set)
        tag.set.push(t2);
    return tag;
  }
  /**
  Define a tag _modifier_, which is a function that, given a tag,
  will return a tag that is a subtag of the original. Applying the
  same modifier to a twice tag will return the same value (`m1(t1)
  == m1(t1)`) and applying multiple modifiers will, regardless or
  order, produce the same tag (`m1(m2(t1)) == m2(m1(t1))`).
  
  When multiple modifiers are applied to a given base tag, each
  smaller set of modifiers is registered as a parent, so that for
  example `m1(m2(m3(t1)))` is a subtype of `m1(m2(t1))`,
  `m1(m3(t1)`, and so on.
  */
  static defineModifier(name2) {
    let mod = new Modifier(name2);
    return (tag) => {
      if (tag.modified.indexOf(mod) > -1)
        return tag;
      return Modifier.get(tag.base || tag, tag.modified.concat(mod).sort((a, b) => a.id - b.id));
    };
  }
};
var nextModifierID = 0;
var Modifier = class _Modifier {
  constructor(name2) {
    this.name = name2;
    this.instances = [];
    this.id = nextModifierID++;
  }
  static get(base, mods) {
    if (!mods.length)
      return base;
    let exists = mods[0].instances.find((t2) => t2.base == base && sameArray(mods, t2.modified));
    if (exists)
      return exists;
    let set = [], tag = new Tag(base.name, set, base, mods);
    for (let m of mods)
      m.instances.push(tag);
    let configs = powerSet(mods);
    for (let parent of base.set)
      if (!parent.modified.length)
        for (let config of configs)
          set.push(_Modifier.get(parent, config));
    return tag;
  }
};
function sameArray(a, b) {
  return a.length == b.length && a.every((x, i) => x == b[i]);
}
function powerSet(array) {
  let sets = [[]];
  for (let i = 0; i < array.length; i++) {
    for (let j = 0, e = sets.length; j < e; j++) {
      sets.push(sets[j].concat(array[i]));
    }
  }
  return sets.sort((a, b) => b.length - a.length);
}
function styleTags(spec) {
  let byName = /* @__PURE__ */ Object.create(null);
  for (let prop in spec) {
    let tags2 = spec[prop];
    if (!Array.isArray(tags2))
      tags2 = [tags2];
    for (let part of prop.split(" "))
      if (part) {
        let pieces = [], mode = 2, rest = part;
        for (let pos = 0; ; ) {
          if (rest == "..." && pos > 0 && pos + 3 == part.length) {
            mode = 1;
            break;
          }
          let m = /^"(?:[^"\\]|\\.)*?"|[^\/!]+/.exec(rest);
          if (!m)
            throw new RangeError("Invalid path: " + part);
          pieces.push(m[0] == "*" ? "" : m[0][0] == '"' ? JSON.parse(m[0]) : m[0]);
          pos += m[0].length;
          if (pos == part.length)
            break;
          let next = part[pos++];
          if (pos == part.length && next == "!") {
            mode = 0;
            break;
          }
          if (next != "/")
            throw new RangeError("Invalid path: " + part);
          rest = part.slice(pos);
        }
        let last = pieces.length - 1, inner = pieces[last];
        if (!inner)
          throw new RangeError("Invalid path: " + part);
        let rule = new Rule(tags2, mode, last > 0 ? pieces.slice(0, last) : null);
        byName[inner] = rule.sort(byName[inner]);
      }
  }
  return ruleNodeProp.add(byName);
}
var ruleNodeProp = new NodeProp({
  combine(a, b) {
    let cur, root, take;
    while (a || b) {
      if (!a || b && a.depth <= b.depth) {
        take = b;
        b = b.next;
      } else {
        take = a;
        a = a.next;
      }
      if (cur && cur.mode == take.mode && !take.context && !cur.context)
        continue;
      let copy = new Rule(take.tags, take.mode, take.context);
      if (cur)
        cur.next = copy;
      else
        root = copy;
      cur = copy;
    }
    return root;
  }
});
var Rule = class {
  constructor(tags2, mode, context, next) {
    this.tags = tags2;
    this.mode = mode;
    this.context = context;
    this.next = next;
  }
  get opaque() {
    return this.mode == 0;
  }
  get inherit() {
    return this.mode == 1;
  }
  sort(other) {
    if (!other || other.depth < this.depth) {
      this.next = other;
      return this;
    }
    other.next = this.sort(other.next);
    return other;
  }
  get depth() {
    return this.context ? this.context.length : 0;
  }
};
Rule.empty = new Rule([], 2, null);
function tagHighlighter(tags2, options) {
  let map = /* @__PURE__ */ Object.create(null);
  for (let style of tags2) {
    if (!Array.isArray(style.tag))
      map[style.tag.id] = style.class;
    else
      for (let tag of style.tag)
        map[tag.id] = style.class;
  }
  let { scope, all = null } = options || {};
  return {
    style: (tags3) => {
      let cls = all;
      for (let tag of tags3) {
        for (let sub of tag.set) {
          let tagClass = map[sub.id];
          if (tagClass) {
            cls = cls ? cls + " " + tagClass : tagClass;
            break;
          }
        }
      }
      return cls;
    },
    scope
  };
}
var t = Tag.define;
var comment = t();
var name = t();
var typeName = t(name);
var propertyName = t(name);
var literal = t();
var string = t(literal);
var number = t(literal);
var content = t();
var heading = t(content);
var keyword = t();
var operator = t();
var punctuation = t();
var bracket = t(punctuation);
var meta = t();
var tags = {
  /**
  A comment.
  */
  comment,
  /**
  A line [comment](#highlight.tags.comment).
  */
  lineComment: t(comment),
  /**
  A block [comment](#highlight.tags.comment).
  */
  blockComment: t(comment),
  /**
  A documentation [comment](#highlight.tags.comment).
  */
  docComment: t(comment),
  /**
  Any kind of identifier.
  */
  name,
  /**
  The [name](#highlight.tags.name) of a variable.
  */
  variableName: t(name),
  /**
  A type [name](#highlight.tags.name).
  */
  typeName,
  /**
  A tag name (subtag of [`typeName`](#highlight.tags.typeName)).
  */
  tagName: t(typeName),
  /**
  A property or field [name](#highlight.tags.name).
  */
  propertyName,
  /**
  An attribute name (subtag of [`propertyName`](#highlight.tags.propertyName)).
  */
  attributeName: t(propertyName),
  /**
  The [name](#highlight.tags.name) of a class.
  */
  className: t(name),
  /**
  A label [name](#highlight.tags.name).
  */
  labelName: t(name),
  /**
  A namespace [name](#highlight.tags.name).
  */
  namespace: t(name),
  /**
  The [name](#highlight.tags.name) of a macro.
  */
  macroName: t(name),
  /**
  A literal value.
  */
  literal,
  /**
  A string [literal](#highlight.tags.literal).
  */
  string,
  /**
  A documentation [string](#highlight.tags.string).
  */
  docString: t(string),
  /**
  A character literal (subtag of [string](#highlight.tags.string)).
  */
  character: t(string),
  /**
  An attribute value (subtag of [string](#highlight.tags.string)).
  */
  attributeValue: t(string),
  /**
  A number [literal](#highlight.tags.literal).
  */
  number,
  /**
  An integer [number](#highlight.tags.number) literal.
  */
  integer: t(number),
  /**
  A floating-point [number](#highlight.tags.number) literal.
  */
  float: t(number),
  /**
  A boolean [literal](#highlight.tags.literal).
  */
  bool: t(literal),
  /**
  Regular expression [literal](#highlight.tags.literal).
  */
  regexp: t(literal),
  /**
  An escape [literal](#highlight.tags.literal), for example a
  backslash escape in a string.
  */
  escape: t(literal),
  /**
  A color [literal](#highlight.tags.literal).
  */
  color: t(literal),
  /**
  A URL [literal](#highlight.tags.literal).
  */
  url: t(literal),
  /**
  A language keyword.
  */
  keyword,
  /**
  The [keyword](#highlight.tags.keyword) for the self or this
  object.
  */
  self: t(keyword),
  /**
  The [keyword](#highlight.tags.keyword) for null.
  */
  null: t(keyword),
  /**
  A [keyword](#highlight.tags.keyword) denoting some atomic value.
  */
  atom: t(keyword),
  /**
  A [keyword](#highlight.tags.keyword) that represents a unit.
  */
  unit: t(keyword),
  /**
  A modifier [keyword](#highlight.tags.keyword).
  */
  modifier: t(keyword),
  /**
  A [keyword](#highlight.tags.keyword) that acts as an operator.
  */
  operatorKeyword: t(keyword),
  /**
  A control-flow related [keyword](#highlight.tags.keyword).
  */
  controlKeyword: t(keyword),
  /**
  A [keyword](#highlight.tags.keyword) that defines something.
  */
  definitionKeyword: t(keyword),
  /**
  A [keyword](#highlight.tags.keyword) related to defining or
  interfacing with modules.
  */
  moduleKeyword: t(keyword),
  /**
  An operator.
  */
  operator,
  /**
  An [operator](#highlight.tags.operator) that dereferences something.
  */
  derefOperator: t(operator),
  /**
  Arithmetic-related [operator](#highlight.tags.operator).
  */
  arithmeticOperator: t(operator),
  /**
  Logical [operator](#highlight.tags.operator).
  */
  logicOperator: t(operator),
  /**
  Bit [operator](#highlight.tags.operator).
  */
  bitwiseOperator: t(operator),
  /**
  Comparison [operator](#highlight.tags.operator).
  */
  compareOperator: t(operator),
  /**
  [Operator](#highlight.tags.operator) that updates its operand.
  */
  updateOperator: t(operator),
  /**
  [Operator](#highlight.tags.operator) that defines something.
  */
  definitionOperator: t(operator),
  /**
  Type-related [operator](#highlight.tags.operator).
  */
  typeOperator: t(operator),
  /**
  Control-flow [operator](#highlight.tags.operator).
  */
  controlOperator: t(operator),
  /**
  Program or markup punctuation.
  */
  punctuation,
  /**
  [Punctuation](#highlight.tags.punctuation) that separates
  things.
  */
  separator: t(punctuation),
  /**
  Bracket-style [punctuation](#highlight.tags.punctuation).
  */
  bracket,
  /**
  Angle [brackets](#highlight.tags.bracket) (usually `<` and `>`
  tokens).
  */
  angleBracket: t(bracket),
  /**
  Square [brackets](#highlight.tags.bracket) (usually `[` and `]`
  tokens).
  */
  squareBracket: t(bracket),
  /**
  Parentheses (usually `(` and `)` tokens). Subtag of
  [bracket](#highlight.tags.bracket).
  */
  paren: t(bracket),
  /**
  Braces (usually `{` and `}` tokens). Subtag of
  [bracket](#highlight.tags.bracket).
  */
  brace: t(bracket),
  /**
  Content, for example plain text in XML or markup documents.
  */
  content,
  /**
  [Content](#highlight.tags.content) that represents a heading.
  */
  heading,
  /**
  A level 1 [heading](#highlight.tags.heading).
  */
  heading1: t(heading),
  /**
  A level 2 [heading](#highlight.tags.heading).
  */
  heading2: t(heading),
  /**
  A level 3 [heading](#highlight.tags.heading).
  */
  heading3: t(heading),
  /**
  A level 4 [heading](#highlight.tags.heading).
  */
  heading4: t(heading),
  /**
  A level 5 [heading](#highlight.tags.heading).
  */
  heading5: t(heading),
  /**
  A level 6 [heading](#highlight.tags.heading).
  */
  heading6: t(heading),
  /**
  A prose [content](#highlight.tags.content) separator (such as a horizontal rule).
  */
  contentSeparator: t(content),
  /**
  [Content](#highlight.tags.content) that represents a list.
  */
  list: t(content),
  /**
  [Content](#highlight.tags.content) that represents a quote.
  */
  quote: t(content),
  /**
  [Content](#highlight.tags.content) that is emphasized.
  */
  emphasis: t(content),
  /**
  [Content](#highlight.tags.content) that is styled strong.
  */
  strong: t(content),
  /**
  [Content](#highlight.tags.content) that is part of a link.
  */
  link: t(content),
  /**
  [Content](#highlight.tags.content) that is styled as code or
  monospace.
  */
  monospace: t(content),
  /**
  [Content](#highlight.tags.content) that has a strike-through
  style.
  */
  strikethrough: t(content),
  /**
  Inserted text in a change-tracking format.
  */
  inserted: t(),
  /**
  Deleted text.
  */
  deleted: t(),
  /**
  Changed text.
  */
  changed: t(),
  /**
  An invalid or unsyntactic element.
  */
  invalid: t(),
  /**
  Metadata or meta-instruction.
  */
  meta,
  /**
  [Metadata](#highlight.tags.meta) that applies to the entire
  document.
  */
  documentMeta: t(meta),
  /**
  [Metadata](#highlight.tags.meta) that annotates or adds
  attributes to a given syntactic element.
  */
  annotation: t(meta),
  /**
  Processing instruction or preprocessor directive. Subtag of
  [meta](#highlight.tags.meta).
  */
  processingInstruction: t(meta),
  /**
  [Modifier](#highlight.Tag^defineModifier) that indicates that a
  given element is being defined. Expected to be used with the
  various [name](#highlight.tags.name) tags.
  */
  definition: Tag.defineModifier("definition"),
  /**
  [Modifier](#highlight.Tag^defineModifier) that indicates that
  something is constant. Mostly expected to be used with
  [variable names](#highlight.tags.variableName).
  */
  constant: Tag.defineModifier("constant"),
  /**
  [Modifier](#highlight.Tag^defineModifier) used to indicate that
  a [variable](#highlight.tags.variableName) or [property
  name](#highlight.tags.propertyName) is being called or defined
  as a function.
  */
  function: Tag.defineModifier("function"),
  /**
  [Modifier](#highlight.Tag^defineModifier) that can be applied to
  [names](#highlight.tags.name) to indicate that they belong to
  the language's standard environment.
  */
  standard: Tag.defineModifier("standard"),
  /**
  [Modifier](#highlight.Tag^defineModifier) that indicates a given
  [names](#highlight.tags.name) is local to some scope.
  */
  local: Tag.defineModifier("local"),
  /**
  A generic variant [modifier](#highlight.Tag^defineModifier) that
  can be used to tag language-specific alternative variants of
  some common tag. It is recommended for themes to define special
  forms of at least the [string](#highlight.tags.string) and
  [variable name](#highlight.tags.variableName) tags, since those
  come up a lot.
  */
  special: Tag.defineModifier("special")
};
for (let name2 in tags) {
  let val = tags[name2];
  if (val instanceof Tag)
    val.name = name2;
}
var classHighlighter = tagHighlighter([
  { tag: tags.link, class: "tok-link" },
  { tag: tags.heading, class: "tok-heading" },
  { tag: tags.emphasis, class: "tok-emphasis" },
  { tag: tags.strong, class: "tok-strong" },
  { tag: tags.keyword, class: "tok-keyword" },
  { tag: tags.atom, class: "tok-atom" },
  { tag: tags.bool, class: "tok-bool" },
  { tag: tags.url, class: "tok-url" },
  { tag: tags.labelName, class: "tok-labelName" },
  { tag: tags.inserted, class: "tok-inserted" },
  { tag: tags.deleted, class: "tok-deleted" },
  { tag: tags.literal, class: "tok-literal" },
  { tag: tags.string, class: "tok-string" },
  { tag: tags.number, class: "tok-number" },
  { tag: [tags.regexp, tags.escape, tags.special(tags.string)], class: "tok-string2" },
  { tag: tags.variableName, class: "tok-variableName" },
  { tag: tags.local(tags.variableName), class: "tok-variableName tok-local" },
  { tag: tags.definition(tags.variableName), class: "tok-variableName tok-definition" },
  { tag: tags.special(tags.variableName), class: "tok-variableName2" },
  { tag: tags.definition(tags.propertyName), class: "tok-propertyName tok-definition" },
  { tag: tags.typeName, class: "tok-typeName" },
  { tag: tags.namespace, class: "tok-namespace" },
  { tag: tags.className, class: "tok-className" },
  { tag: tags.macroName, class: "tok-macroName" },
  { tag: tags.propertyName, class: "tok-propertyName" },
  { tag: tags.operator, class: "tok-operator" },
  { tag: tags.comment, class: "tok-comment" },
  { tag: tags.meta, class: "tok-meta" },
  { tag: tags.invalid, class: "tok-invalid" },
  { tag: tags.punctuation, class: "tok-punctuation" }
]);

// node_modules/@lezer/markdown/dist/index.js
var CompositeBlock = class _CompositeBlock {
  static create(type, value, from, parentHash, end) {
    let hash = parentHash + (parentHash << 8) + type + (value << 4) | 0;
    return new _CompositeBlock(type, value, from, hash, end, [], []);
  }
  constructor(type, value, from, hash, end, children, positions) {
    this.type = type;
    this.value = value;
    this.from = from;
    this.hash = hash;
    this.end = end;
    this.children = children;
    this.positions = positions;
    this.blankFirstLine = false;
    this.hashProp = [[NodeProp.contextHash, hash]];
  }
  addChild(child, pos) {
    if (child.prop(NodeProp.contextHash) != this.hash)
      child = new Tree(child.type, child.children, child.positions, child.length, this.hashProp);
    this.children.push(child);
    this.positions.push(pos);
  }
  toTree(nodeSet, end = this.end) {
    let last = this.children.length - 1;
    if (last >= 0)
      end = Math.max(end, this.positions[last] + this.children[last].length + this.from);
    return new Tree(nodeSet.types[this.type], this.children, this.positions, end - this.from).balance({
      makeTree: (children, positions, length) => new Tree(NodeType.none, children, positions, length, this.hashProp)
    });
  }
};
var Type;
(function(Type2) {
  Type2[Type2["Document"] = 1] = "Document";
  Type2[Type2["CodeBlock"] = 2] = "CodeBlock";
  Type2[Type2["FencedCode"] = 3] = "FencedCode";
  Type2[Type2["Blockquote"] = 4] = "Blockquote";
  Type2[Type2["HorizontalRule"] = 5] = "HorizontalRule";
  Type2[Type2["BulletList"] = 6] = "BulletList";
  Type2[Type2["OrderedList"] = 7] = "OrderedList";
  Type2[Type2["ListItem"] = 8] = "ListItem";
  Type2[Type2["ATXHeading1"] = 9] = "ATXHeading1";
  Type2[Type2["ATXHeading2"] = 10] = "ATXHeading2";
  Type2[Type2["ATXHeading3"] = 11] = "ATXHeading3";
  Type2[Type2["ATXHeading4"] = 12] = "ATXHeading4";
  Type2[Type2["ATXHeading5"] = 13] = "ATXHeading5";
  Type2[Type2["ATXHeading6"] = 14] = "ATXHeading6";
  Type2[Type2["SetextHeading1"] = 15] = "SetextHeading1";
  Type2[Type2["SetextHeading2"] = 16] = "SetextHeading2";
  Type2[Type2["HTMLBlock"] = 17] = "HTMLBlock";
  Type2[Type2["LinkReference"] = 18] = "LinkReference";
  Type2[Type2["Paragraph"] = 19] = "Paragraph";
  Type2[Type2["CommentBlock"] = 20] = "CommentBlock";
  Type2[Type2["ProcessingInstructionBlock"] = 21] = "ProcessingInstructionBlock";
  Type2[Type2["Escape"] = 22] = "Escape";
  Type2[Type2["Entity"] = 23] = "Entity";
  Type2[Type2["HardBreak"] = 24] = "HardBreak";
  Type2[Type2["Emphasis"] = 25] = "Emphasis";
  Type2[Type2["StrongEmphasis"] = 26] = "StrongEmphasis";
  Type2[Type2["Link"] = 27] = "Link";
  Type2[Type2["Image"] = 28] = "Image";
  Type2[Type2["InlineCode"] = 29] = "InlineCode";
  Type2[Type2["HTMLTag"] = 30] = "HTMLTag";
  Type2[Type2["Comment"] = 31] = "Comment";
  Type2[Type2["ProcessingInstruction"] = 32] = "ProcessingInstruction";
  Type2[Type2["Autolink"] = 33] = "Autolink";
  Type2[Type2["HeaderMark"] = 34] = "HeaderMark";
  Type2[Type2["QuoteMark"] = 35] = "QuoteMark";
  Type2[Type2["ListMark"] = 36] = "ListMark";
  Type2[Type2["LinkMark"] = 37] = "LinkMark";
  Type2[Type2["EmphasisMark"] = 38] = "EmphasisMark";
  Type2[Type2["CodeMark"] = 39] = "CodeMark";
  Type2[Type2["CodeText"] = 40] = "CodeText";
  Type2[Type2["CodeInfo"] = 41] = "CodeInfo";
  Type2[Type2["LinkTitle"] = 42] = "LinkTitle";
  Type2[Type2["LinkLabel"] = 43] = "LinkLabel";
  Type2[Type2["URL"] = 44] = "URL";
})(Type || (Type = {}));
var LeafBlock = class {
  /**
  @internal
  */
  constructor(start, content2) {
    this.start = start;
    this.content = content2;
    this.marks = [];
    this.parsers = [];
  }
};
var Line = class {
  constructor() {
    this.text = "";
    this.baseIndent = 0;
    this.basePos = 0;
    this.depth = 0;
    this.markers = [];
    this.pos = 0;
    this.indent = 0;
    this.next = -1;
  }
  /**
  @internal
  */
  forward() {
    if (this.basePos > this.pos)
      this.forwardInner();
  }
  /**
  @internal
  */
  forwardInner() {
    let newPos = this.skipSpace(this.basePos);
    this.indent = this.countIndent(newPos, this.pos, this.indent);
    this.pos = newPos;
    this.next = newPos == this.text.length ? -1 : this.text.charCodeAt(newPos);
  }
  /**
  Skip whitespace after the given position, return the position of
  the next non-space character or the end of the line if there's
  only space after `from`.
  */
  skipSpace(from) {
    return skipSpace(this.text, from);
  }
  /**
  @internal
  */
  reset(text) {
    this.text = text;
    this.baseIndent = this.basePos = this.pos = this.indent = 0;
    this.forwardInner();
    this.depth = 1;
    while (this.markers.length)
      this.markers.pop();
  }
  /**
  Move the line's base position forward to the given position.
  This should only be called by composite [block
  parsers](#BlockParser.parse) or [markup skipping
  functions](#NodeSpec.composite).
  */
  moveBase(to) {
    this.basePos = to;
    this.baseIndent = this.countIndent(to, this.pos, this.indent);
  }
  /**
  Move the line's base position forward to the given _column_.
  */
  moveBaseColumn(indent) {
    this.baseIndent = indent;
    this.basePos = this.findColumn(indent);
  }
  /**
  Store a composite-block-level marker. Should be called from
  [markup skipping functions](#NodeSpec.composite) when they
  consume any non-whitespace characters.
  */
  addMarker(elt2) {
    this.markers.push(elt2);
  }
  /**
  Find the column position at `to`, optionally starting at a given
  position and column.
  */
  countIndent(to, from = 0, indent = 0) {
    for (let i = from; i < to; i++)
      indent += this.text.charCodeAt(i) == 9 ? 4 - indent % 4 : 1;
    return indent;
  }
  /**
  Find the position corresponding to the given column.
  */
  findColumn(goal) {
    let i = 0;
    for (let indent = 0; i < this.text.length && indent < goal; i++)
      indent += this.text.charCodeAt(i) == 9 ? 4 - indent % 4 : 1;
    return i;
  }
  /**
  @internal
  */
  scrub() {
    if (!this.baseIndent)
      return this.text;
    let result = "";
    for (let i = 0; i < this.basePos; i++)
      result += " ";
    return result + this.text.slice(this.basePos);
  }
};
function skipForList(bl, cx, line) {
  if (line.pos == line.text.length || bl != cx.block && line.indent >= cx.stack[line.depth + 1].value + line.baseIndent)
    return true;
  if (line.indent >= line.baseIndent + 4)
    return false;
  let size = (bl.type == Type.OrderedList ? isOrderedList : isBulletList)(line, cx, false);
  return size > 0 && (bl.type != Type.BulletList || isHorizontalRule(line, cx, false) < 0) && line.text.charCodeAt(line.pos + size - 1) == bl.value;
}
var DefaultSkipMarkup = {
  [Type.Blockquote](bl, cx, line) {
    if (line.next != 62)
      return false;
    line.markers.push(elt(Type.QuoteMark, cx.lineStart + line.pos, cx.lineStart + line.pos + 1));
    line.moveBase(line.pos + (space(line.text.charCodeAt(line.pos + 1)) ? 2 : 1));
    bl.end = cx.lineStart + line.text.length;
    return true;
  },
  [Type.ListItem](bl, _cx, line) {
    if (line.next < 0 ? bl.blankFirstLine && bl.children.length == 1 : line.indent < line.baseIndent + bl.value)
      return false;
    line.moveBaseColumn(line.baseIndent + bl.value);
    return true;
  },
  [Type.OrderedList]: skipForList,
  [Type.BulletList]: skipForList,
  [Type.Document]() {
    return true;
  }
};
function space(ch) {
  return ch == 32 || ch == 9 || ch == 10 || ch == 13;
}
function skipSpace(line, i = 0) {
  while (i < line.length && space(line.charCodeAt(i)))
    i++;
  return i;
}
function skipSpaceBack(line, i, to) {
  while (i > to && space(line.charCodeAt(i - 1)))
    i--;
  return i;
}
function isFencedCode(line) {
  if (line.next != 96 && line.next != 126)
    return -1;
  let pos = line.pos + 1;
  while (pos < line.text.length && line.text.charCodeAt(pos) == line.next)
    pos++;
  if (pos < line.pos + 3)
    return -1;
  if (line.next == 96) {
    for (let i = pos; i < line.text.length; i++)
      if (line.text.charCodeAt(i) == 96)
        return -1;
  }
  return pos;
}
function isBlockquote(line) {
  return line.next != 62 ? -1 : line.text.charCodeAt(line.pos + 1) == 32 ? 2 : 1;
}
function isHorizontalRule(line, cx, breaking) {
  if (line.next != 42 && line.next != 45 && line.next != 95)
    return -1;
  let count = 1;
  for (let pos = line.pos + 1; pos < line.text.length; pos++) {
    let ch = line.text.charCodeAt(pos);
    if (ch == line.next)
      count++;
    else if (!space(ch))
      return -1;
  }
  if (breaking && line.next == 45 && isSetextUnderline(line) > -1 && line.depth == cx.stack.length && cx.parser.leafBlockParsers.indexOf(DefaultLeafBlocks.SetextHeading) > -1)
    return -1;
  return count < 3 ? -1 : 1;
}
function inList(cx, type) {
  for (let i = cx.stack.length - 1; i >= 0; i--)
    if (cx.stack[i].type == type)
      return true;
  return false;
}
function isBulletList(line, cx, breaking) {
  return (line.next == 45 || line.next == 43 || line.next == 42) && (line.pos == line.text.length - 1 || space(line.text.charCodeAt(line.pos + 1))) && (!breaking || inList(cx, Type.BulletList) || line.skipSpace(line.pos + 2) < line.text.length) ? 1 : -1;
}
function isOrderedList(line, cx, breaking) {
  let pos = line.pos, next = line.next;
  for (; ; ) {
    if (next >= 48 && next <= 57)
      pos++;
    else
      break;
    if (pos == line.text.length)
      return -1;
    next = line.text.charCodeAt(pos);
  }
  if (pos == line.pos || pos > line.pos + 9 || next != 46 && next != 41 || pos < line.text.length - 1 && !space(line.text.charCodeAt(pos + 1)) || breaking && !inList(cx, Type.OrderedList) && (line.skipSpace(pos + 1) == line.text.length || pos > line.pos + 1 || line.next != 49))
    return -1;
  return pos + 1 - line.pos;
}
function isAtxHeading(line) {
  if (line.next != 35)
    return -1;
  let pos = line.pos + 1;
  while (pos < line.text.length && line.text.charCodeAt(pos) == 35)
    pos++;
  if (pos < line.text.length && !space(line.text.charCodeAt(pos)))
    return -1;
  let size = pos - line.pos;
  return size > 6 ? -1 : size;
}
function isSetextUnderline(line) {
  if (line.next != 45 && line.next != 61 || line.indent >= line.baseIndent + 4)
    return -1;
  let pos = line.pos + 1;
  while (pos < line.text.length && line.text.charCodeAt(pos) == line.next)
    pos++;
  let end = pos;
  while (pos < line.text.length && space(line.text.charCodeAt(pos)))
    pos++;
  return pos == line.text.length ? end : -1;
}
var EmptyLine = /^[ \t]*$/;
var CommentEnd = /-->/;
var ProcessingEnd = /\?>/;
var HTMLBlockStyle = [
  [/^<(?:script|pre|style|textarea)(?:\s|>|$)/i, /<\/(?:script|pre|style|textarea)>/i],
  [/^\s*<!--/, CommentEnd],
  [/^\s*<\?/, ProcessingEnd],
  [/^\s*<![A-Z]/, />/],
  [/^\s*<!\[CDATA\[/, /\]\]>/],
  [/^\s*<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h1|h2|h3|h4|h5|h6|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|section|source|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:\s|\/?>|$)/i, EmptyLine],
  [/^\s*(?:<\/[a-z][\w-]*\s*>|<[a-z][\w-]*(\s+[a-z:_][\w-.]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)*\s*>)\s*$/i, EmptyLine]
];
function isHTMLBlock(line, _cx, breaking) {
  if (line.next != 60)
    return -1;
  let rest = line.text.slice(line.pos);
  for (let i = 0, e = HTMLBlockStyle.length - (breaking ? 1 : 0); i < e; i++)
    if (HTMLBlockStyle[i][0].test(rest))
      return i;
  return -1;
}
function getListIndent(line, pos) {
  let indentAfter = line.countIndent(pos, line.pos, line.indent);
  let skipped = line.skipSpace(pos);
  let indented = line.countIndent(skipped, pos, indentAfter);
  return indented >= indentAfter + 5 || skipped == line.text.length ? indentAfter + 1 : indented;
}
function addCodeText(marks, from, to) {
  let last = marks.length - 1;
  if (last >= 0 && marks[last].to == from && marks[last].type == Type.CodeText)
    marks[last].to = to;
  else
    marks.push(elt(Type.CodeText, from, to));
}
var DefaultBlockParsers = {
  LinkReference: void 0,
  IndentedCode(cx, line) {
    let base = line.baseIndent + 4;
    if (line.indent < base)
      return false;
    let start = line.findColumn(base);
    let from = cx.lineStart + start, to = cx.lineStart + line.text.length;
    let marks = [], pendingMarks = [];
    addCodeText(marks, from, to);
    while (cx.nextLine() && line.depth >= cx.stack.length) {
      if (line.pos == line.text.length) {
        addCodeText(pendingMarks, cx.lineStart - 1, cx.lineStart);
        for (let m of line.markers)
          pendingMarks.push(m);
      } else if (line.indent < base) {
        break;
      } else {
        if (pendingMarks.length) {
          for (let m of pendingMarks) {
            if (m.type == Type.CodeText)
              addCodeText(marks, m.from, m.to);
            else
              marks.push(m);
          }
          pendingMarks = [];
        }
        addCodeText(marks, cx.lineStart - 1, cx.lineStart);
        for (let m of line.markers)
          marks.push(m);
        to = cx.lineStart + line.text.length;
        let codeStart = cx.lineStart + line.findColumn(line.baseIndent + 4);
        if (codeStart < to)
          addCodeText(marks, codeStart, to);
      }
    }
    if (pendingMarks.length) {
      pendingMarks = pendingMarks.filter((m) => m.type != Type.CodeText);
      if (pendingMarks.length)
        line.markers = pendingMarks.concat(line.markers);
    }
    cx.addNode(cx.buffer.writeElements(marks, -from).finish(Type.CodeBlock, to - from), from);
    return true;
  },
  FencedCode(cx, line) {
    let fenceEnd = isFencedCode(line);
    if (fenceEnd < 0)
      return false;
    let from = cx.lineStart + line.pos, ch = line.next, len = fenceEnd - line.pos;
    let infoFrom = line.skipSpace(fenceEnd), infoTo = skipSpaceBack(line.text, line.text.length, infoFrom);
    let marks = [elt(Type.CodeMark, from, from + len)];
    if (infoFrom < infoTo)
      marks.push(elt(Type.CodeInfo, cx.lineStart + infoFrom, cx.lineStart + infoTo));
    for (let first = true, empty = true, hasLine = false; cx.nextLine() && line.depth >= cx.stack.length; first = false) {
      let i = line.pos;
      if (line.indent - line.baseIndent < 4)
        while (i < line.text.length && line.text.charCodeAt(i) == ch)
          i++;
      if (i - line.pos >= len && line.skipSpace(i) == line.text.length) {
        for (let m of line.markers)
          marks.push(m);
        if (empty && hasLine)
          addCodeText(marks, cx.lineStart - 1, cx.lineStart);
        marks.push(elt(Type.CodeMark, cx.lineStart + line.pos, cx.lineStart + i));
        cx.nextLine();
        break;
      } else {
        hasLine = true;
        if (!first) {
          addCodeText(marks, cx.lineStart - 1, cx.lineStart);
          empty = false;
        }
        for (let m of line.markers)
          marks.push(m);
        let textStart = cx.lineStart + line.basePos, textEnd = cx.lineStart + line.text.length;
        if (textStart < textEnd) {
          addCodeText(marks, textStart, textEnd);
          empty = false;
        }
      }
    }
    cx.addNode(cx.buffer.writeElements(marks, -from).finish(Type.FencedCode, cx.prevLineEnd() - from), from);
    return true;
  },
  Blockquote(cx, line) {
    let size = isBlockquote(line);
    if (size < 0)
      return false;
    cx.startContext(Type.Blockquote, line.pos);
    cx.addNode(Type.QuoteMark, cx.lineStart + line.pos, cx.lineStart + line.pos + 1);
    line.moveBase(line.pos + size);
    return null;
  },
  HorizontalRule(cx, line) {
    if (isHorizontalRule(line, cx, false) < 0)
      return false;
    let from = cx.lineStart + line.pos;
    cx.nextLine();
    cx.addNode(Type.HorizontalRule, from);
    return true;
  },
  BulletList(cx, line) {
    let size = isBulletList(line, cx, false);
    if (size < 0)
      return false;
    if (cx.block.type != Type.BulletList)
      cx.startContext(Type.BulletList, line.basePos, line.next);
    let newBase = getListIndent(line, line.pos + 1);
    cx.startContext(Type.ListItem, line.basePos, newBase - line.baseIndent);
    cx.addNode(Type.ListMark, cx.lineStart + line.pos, cx.lineStart + line.pos + size);
    line.moveBaseColumn(newBase);
    cx.block.blankFirstLine = newBase >= line.text.length;
    return null;
  },
  OrderedList(cx, line) {
    let size = isOrderedList(line, cx, false);
    if (size < 0)
      return false;
    if (cx.block.type != Type.OrderedList)
      cx.startContext(Type.OrderedList, line.basePos, line.text.charCodeAt(line.pos + size - 1));
    let newBase = getListIndent(line, line.pos + size);
    cx.startContext(Type.ListItem, line.basePos, newBase - line.baseIndent);
    cx.addNode(Type.ListMark, cx.lineStart + line.pos, cx.lineStart + line.pos + size);
    line.moveBaseColumn(newBase);
    cx.block.blankFirstLine = newBase == line.text.length;
    return null;
  },
  ATXHeading(cx, line) {
    let size = isAtxHeading(line);
    if (size < 0)
      return false;
    let off = line.pos, from = cx.lineStart + off;
    let endOfSpace = skipSpaceBack(line.text, line.text.length, off), after = endOfSpace;
    while (after > off && line.text.charCodeAt(after - 1) == line.next)
      after--;
    if (after == endOfSpace || after == off || !space(line.text.charCodeAt(after - 1)))
      after = line.text.length;
    let buf = cx.buffer.write(Type.HeaderMark, 0, size).writeElements(cx.parser.parseInline(line.text.slice(off + size + 1, after), from + size + 1), -from);
    if (after < line.text.length)
      buf.write(Type.HeaderMark, after - off, endOfSpace - off);
    let node = buf.finish(Type.ATXHeading1 - 1 + size, line.text.length - off);
    cx.nextLine();
    cx.addNode(node, from);
    return true;
  },
  HTMLBlock(cx, line) {
    let type = isHTMLBlock(line, cx, false);
    if (type < 0)
      return false;
    let from = cx.lineStart + line.pos, end = HTMLBlockStyle[type][1];
    let marks = [], trailing = end != EmptyLine;
    while (!end.test(line.text) && cx.nextLine()) {
      if (line.depth < cx.stack.length) {
        trailing = false;
        break;
      }
      for (let m of line.markers)
        marks.push(m);
    }
    if (trailing)
      cx.nextLine();
    let nodeType = end == CommentEnd ? Type.CommentBlock : end == ProcessingEnd ? Type.ProcessingInstructionBlock : Type.HTMLBlock;
    let to = cx.prevLineEnd();
    cx.addNode(cx.buffer.writeElements(marks, -from).finish(nodeType, to - from), from);
    return true;
  },
  SetextHeading: void 0
  // Specifies relative precedence for block-continue function
};
var LinkReferenceParser = class {
  constructor(leaf) {
    this.stage = 0;
    this.elts = [];
    this.pos = 0;
    this.start = leaf.start;
    this.advance(leaf.content);
  }
  nextLine(cx, line, leaf) {
    if (this.stage == -1)
      return false;
    let content2 = leaf.content + "\n" + line.scrub();
    let finish = this.advance(content2);
    if (finish > -1 && finish < content2.length)
      return this.complete(cx, leaf, finish);
    return false;
  }
  finish(cx, leaf) {
    if ((this.stage == 2 || this.stage == 3) && skipSpace(leaf.content, this.pos) == leaf.content.length)
      return this.complete(cx, leaf, leaf.content.length);
    return false;
  }
  complete(cx, leaf, len) {
    cx.addLeafElement(leaf, elt(Type.LinkReference, this.start, this.start + len, this.elts));
    return true;
  }
  nextStage(elt2) {
    if (elt2) {
      this.pos = elt2.to - this.start;
      this.elts.push(elt2);
      this.stage++;
      return true;
    }
    if (elt2 === false)
      this.stage = -1;
    return false;
  }
  advance(content2) {
    for (; ; ) {
      if (this.stage == -1) {
        return -1;
      } else if (this.stage == 0) {
        if (!this.nextStage(parseLinkLabel(content2, this.pos, this.start, true)))
          return -1;
        if (content2.charCodeAt(this.pos) != 58)
          return this.stage = -1;
        this.elts.push(elt(Type.LinkMark, this.pos + this.start, this.pos + this.start + 1));
        this.pos++;
      } else if (this.stage == 1) {
        if (!this.nextStage(parseURL(content2, skipSpace(content2, this.pos), this.start)))
          return -1;
      } else if (this.stage == 2) {
        let skip = skipSpace(content2, this.pos), end = 0;
        if (skip > this.pos) {
          let title = parseLinkTitle(content2, skip, this.start);
          if (title) {
            let titleEnd = lineEnd(content2, title.to - this.start);
            if (titleEnd > 0) {
              this.nextStage(title);
              end = titleEnd;
            }
          }
        }
        if (!end)
          end = lineEnd(content2, this.pos);
        return end > 0 && end < content2.length ? end : -1;
      } else {
        return lineEnd(content2, this.pos);
      }
    }
  }
};
function lineEnd(text, pos) {
  for (; pos < text.length; pos++) {
    let next = text.charCodeAt(pos);
    if (next == 10)
      break;
    if (!space(next))
      return -1;
  }
  return pos;
}
var SetextHeadingParser = class {
  nextLine(cx, line, leaf) {
    let underline = line.depth < cx.stack.length ? -1 : isSetextUnderline(line);
    let next = line.next;
    if (underline < 0)
      return false;
    let underlineMark = elt(Type.HeaderMark, cx.lineStart + line.pos, cx.lineStart + underline);
    for (let m of line.markers)
      leaf.marks.push(m);
    cx.nextLine();
    cx.addLeafElement(leaf, elt(next == 61 ? Type.SetextHeading1 : Type.SetextHeading2, leaf.start, cx.prevLineEnd(), [
      ...cx.parser.parseInline(leaf.content, leaf.start),
      underlineMark
    ]));
    return true;
  }
  finish() {
    return false;
  }
};
var DefaultLeafBlocks = {
  LinkReference(_, leaf) {
    return leaf.content.charCodeAt(0) == 91 ? new LinkReferenceParser(leaf) : null;
  },
  SetextHeading() {
    return new SetextHeadingParser();
  }
};
var DefaultEndLeaf = [
  (_, line) => isAtxHeading(line) >= 0,
  (_, line) => isFencedCode(line) >= 0,
  (_, line) => isBlockquote(line) >= 0,
  (p, line) => isBulletList(line, p, true) >= 0,
  (p, line) => isOrderedList(line, p, true) >= 0,
  (p, line) => isHorizontalRule(line, p, true) >= 0,
  (p, line) => isHTMLBlock(line, p, true) >= 0
];
var scanLineResult = { text: "", end: 0 };
var BlockContext = class {
  /**
  @internal
  */
  constructor(parser2, input, fragments, ranges) {
    this.parser = parser2;
    this.input = input;
    this.ranges = ranges;
    this.line = new Line();
    this.atEnd = false;
    this.reusePlaceholders = /* @__PURE__ */ new Map();
    this.stoppedAt = null;
    this.rangeI = 0;
    this.to = ranges[ranges.length - 1].to;
    this.lineStart = this.absoluteLineStart = this.absoluteLineEnd = ranges[0].from;
    this.block = CompositeBlock.create(Type.Document, 0, this.lineStart, 0, 0);
    this.stack = [this.block];
    this.fragments = fragments.length ? new FragmentCursor(fragments, input) : null;
    this.readLine();
  }
  get parsedPos() {
    return this.absoluteLineStart;
  }
  advance() {
    if (this.stoppedAt != null && this.absoluteLineStart > this.stoppedAt)
      return this.finish();
    let { line } = this;
    for (; ; ) {
      for (let markI = 0; ; ) {
        let next = line.depth < this.stack.length ? this.stack[this.stack.length - 1] : null;
        while (markI < line.markers.length && (!next || line.markers[markI].from < next.end)) {
          let mark = line.markers[markI++];
          this.addNode(mark.type, mark.from, mark.to);
        }
        if (!next)
          break;
        this.finishContext();
      }
      if (line.pos < line.text.length)
        break;
      if (!this.nextLine())
        return this.finish();
    }
    if (this.fragments && this.reuseFragment(line.basePos))
      return null;
    start: for (; ; ) {
      for (let type of this.parser.blockParsers)
        if (type) {
          let result = type(this, line);
          if (result != false) {
            if (result == true)
              return null;
            line.forward();
            continue start;
          }
        }
      break;
    }
    if (line.pos == line.text.length)
      return this.nextLine() ? null : this.finish();
    let leaf = new LeafBlock(this.lineStart + line.pos, line.text.slice(line.pos));
    for (let parse of this.parser.leafBlockParsers)
      if (parse) {
        let parser2 = parse(this, leaf);
        if (parser2)
          leaf.parsers.push(parser2);
      }
    lines: while (this.nextLine()) {
      if (line.pos == line.text.length)
        break;
      if (line.indent < line.baseIndent + 4) {
        for (let stop of this.parser.endLeafBlock)
          if (stop(this, line, leaf))
            break lines;
      }
      for (let parser2 of leaf.parsers)
        if (parser2.nextLine(this, line, leaf))
          return null;
      leaf.content += "\n" + line.scrub();
      for (let m of line.markers)
        leaf.marks.push(m);
    }
    this.finishLeaf(leaf);
    return null;
  }
  stopAt(pos) {
    if (this.stoppedAt != null && this.stoppedAt < pos)
      throw new RangeError("Can't move stoppedAt forward");
    this.stoppedAt = pos;
  }
  reuseFragment(start) {
    if (!this.fragments.moveTo(this.absoluteLineStart + start, this.absoluteLineStart) || !this.fragments.matches(this.block.hash))
      return false;
    let taken = this.fragments.takeNodes(this);
    if (!taken)
      return false;
    this.absoluteLineStart += taken;
    this.lineStart = toRelative(this.absoluteLineStart, this.ranges);
    this.moveRangeI();
    if (this.absoluteLineStart < this.to) {
      this.lineStart++;
      this.absoluteLineStart++;
      this.readLine();
    } else {
      this.atEnd = true;
      this.readLine();
    }
    return true;
  }
  /**
  The number of parent blocks surrounding the current block.
  */
  get depth() {
    return this.stack.length;
  }
  /**
  Get the type of the parent block at the given depth. When no
  depth is passed, return the type of the innermost parent.
  */
  parentType(depth = this.depth - 1) {
    return this.parser.nodeSet.types[this.stack[depth].type];
  }
  /**
  Move to the next input line. This should only be called by
  (non-composite) [block parsers](#BlockParser.parse) that consume
  the line directly, or leaf block parser
  [`nextLine`](#LeafBlockParser.nextLine) methods when they
  consume the current line (and return true).
  */
  nextLine() {
    this.lineStart += this.line.text.length;
    if (this.absoluteLineEnd >= this.to) {
      this.absoluteLineStart = this.absoluteLineEnd;
      this.atEnd = true;
      this.readLine();
      return false;
    } else {
      this.lineStart++;
      this.absoluteLineStart = this.absoluteLineEnd + 1;
      this.moveRangeI();
      this.readLine();
      return true;
    }
  }
  /**
  Retrieve the text of the line after the current one, without
  actually moving the context's current line forward.
  */
  peekLine() {
    return this.scanLine(this.absoluteLineEnd + 1).text;
  }
  moveRangeI() {
    while (this.rangeI < this.ranges.length - 1 && this.absoluteLineStart >= this.ranges[this.rangeI].to) {
      this.rangeI++;
      this.absoluteLineStart = Math.max(this.absoluteLineStart, this.ranges[this.rangeI].from);
    }
  }
  /**
  @internal
  Collect the text for the next line.
  */
  scanLine(start) {
    let r = scanLineResult;
    r.end = start;
    if (start >= this.to) {
      r.text = "";
    } else {
      r.text = this.lineChunkAt(start);
      r.end += r.text.length;
      if (this.ranges.length > 1) {
        let textOffset = this.absoluteLineStart, rangeI = this.rangeI;
        while (this.ranges[rangeI].to < r.end) {
          rangeI++;
          let nextFrom = this.ranges[rangeI].from;
          let after = this.lineChunkAt(nextFrom);
          r.end = nextFrom + after.length;
          r.text = r.text.slice(0, this.ranges[rangeI - 1].to - textOffset) + after;
          textOffset = r.end - r.text.length;
        }
      }
    }
    return r;
  }
  /**
  @internal
  Populate this.line with the content of the next line. Skip
  leading characters covered by composite blocks.
  */
  readLine() {
    let { line } = this, { text, end } = this.scanLine(this.absoluteLineStart);
    this.absoluteLineEnd = end;
    line.reset(text);
    for (; line.depth < this.stack.length; line.depth++) {
      let cx = this.stack[line.depth], handler = this.parser.skipContextMarkup[cx.type];
      if (!handler)
        throw new Error("Unhandled block context " + Type[cx.type]);
      let marks = this.line.markers.length;
      if (!handler(cx, this, line)) {
        if (this.line.markers.length > marks)
          cx.end = this.line.markers[this.line.markers.length - 1].to;
        line.forward();
        break;
      }
      line.forward();
    }
  }
  lineChunkAt(pos) {
    let next = this.input.chunk(pos), text;
    if (!this.input.lineChunks) {
      let eol = next.indexOf("\n");
      text = eol < 0 ? next : next.slice(0, eol);
    } else {
      text = next == "\n" ? "" : next;
    }
    return pos + text.length > this.to ? text.slice(0, this.to - pos) : text;
  }
  /**
  The end position of the previous line.
  */
  prevLineEnd() {
    return this.atEnd ? this.lineStart : this.lineStart - 1;
  }
  /**
  @internal
  */
  startContext(type, start, value = 0) {
    this.block = CompositeBlock.create(type, value, this.lineStart + start, this.block.hash, this.lineStart + this.line.text.length);
    this.stack.push(this.block);
  }
  /**
  Start a composite block. Should only be called from [block
  parser functions](#BlockParser.parse) that return null.
  */
  startComposite(type, start, value = 0) {
    this.startContext(this.parser.getNodeType(type), start, value);
  }
  /**
  @internal
  */
  addNode(block, from, to) {
    if (typeof block == "number")
      block = new Tree(this.parser.nodeSet.types[block], none, none, (to !== null && to !== void 0 ? to : this.prevLineEnd()) - from);
    this.block.addChild(block, from - this.block.from);
  }
  /**
  Add a block element. Can be called by [block
  parsers](#BlockParser.parse).
  */
  addElement(elt2) {
    this.block.addChild(elt2.toTree(this.parser.nodeSet), elt2.from - this.block.from);
  }
  /**
  Add a block element from a [leaf parser](#LeafBlockParser). This
  makes sure any extra composite block markup (such as blockquote
  markers) inside the block are also added to the syntax tree.
  */
  addLeafElement(leaf, elt2) {
    this.addNode(this.buffer.writeElements(injectMarks(elt2.children, leaf.marks), -elt2.from).finish(elt2.type, elt2.to - elt2.from), elt2.from);
  }
  /**
  @internal
  */
  finishContext() {
    let cx = this.stack.pop();
    let top = this.stack[this.stack.length - 1];
    top.addChild(cx.toTree(this.parser.nodeSet), cx.from - top.from);
    this.block = top;
  }
  finish() {
    while (this.stack.length > 1)
      this.finishContext();
    return this.addGaps(this.block.toTree(this.parser.nodeSet, this.lineStart));
  }
  addGaps(tree) {
    return this.ranges.length > 1 ? injectGaps(this.ranges, 0, tree.topNode, this.ranges[0].from, this.reusePlaceholders) : tree;
  }
  /**
  @internal
  */
  finishLeaf(leaf) {
    for (let parser2 of leaf.parsers)
      if (parser2.finish(this, leaf))
        return;
    let inline = injectMarks(this.parser.parseInline(leaf.content, leaf.start), leaf.marks);
    this.addNode(this.buffer.writeElements(inline, -leaf.start).finish(Type.Paragraph, leaf.content.length), leaf.start);
  }
  elt(type, from, to, children) {
    if (typeof type == "string")
      return elt(this.parser.getNodeType(type), from, to, children);
    return new TreeElement(type, from);
  }
  /**
  @internal
  */
  get buffer() {
    return new Buffer2(this.parser.nodeSet);
  }
};
function injectGaps(ranges, rangeI, tree, offset, dummies) {
  let rangeEnd = ranges[rangeI].to;
  let children = [], positions = [], start = tree.from + offset;
  function movePastNext(upto, inclusive) {
    while (inclusive ? upto >= rangeEnd : upto > rangeEnd) {
      let size = ranges[rangeI + 1].from - rangeEnd;
      offset += size;
      upto += size;
      rangeI++;
      rangeEnd = ranges[rangeI].to;
    }
  }
  for (let ch = tree.firstChild; ch; ch = ch.nextSibling) {
    movePastNext(ch.from + offset, true);
    let from = ch.from + offset, node, reuse = dummies.get(ch.tree);
    if (reuse) {
      node = reuse;
    } else if (ch.to + offset > rangeEnd) {
      node = injectGaps(ranges, rangeI, ch, offset, dummies);
      movePastNext(ch.to + offset, false);
    } else {
      node = ch.toTree();
    }
    children.push(node);
    positions.push(from - start);
  }
  movePastNext(tree.to + offset, false);
  return new Tree(tree.type, children, positions, tree.to + offset - start, tree.tree ? tree.tree.propValues : void 0);
}
var MarkdownParser = class _MarkdownParser extends Parser {
  /**
  @internal
  */
  constructor(nodeSet, blockParsers, leafBlockParsers, blockNames, endLeafBlock, skipContextMarkup, inlineParsers, inlineNames, wrappers) {
    super();
    this.nodeSet = nodeSet;
    this.blockParsers = blockParsers;
    this.leafBlockParsers = leafBlockParsers;
    this.blockNames = blockNames;
    this.endLeafBlock = endLeafBlock;
    this.skipContextMarkup = skipContextMarkup;
    this.inlineParsers = inlineParsers;
    this.inlineNames = inlineNames;
    this.wrappers = wrappers;
    this.nodeTypes = /* @__PURE__ */ Object.create(null);
    for (let t2 of nodeSet.types)
      this.nodeTypes[t2.name] = t2.id;
  }
  createParse(input, fragments, ranges) {
    let parse = new BlockContext(this, input, fragments, ranges);
    for (let w of this.wrappers)
      parse = w(parse, input, fragments, ranges);
    return parse;
  }
  /**
  Reconfigure the parser.
  */
  configure(spec) {
    let config = resolveConfig(spec);
    if (!config)
      return this;
    let { nodeSet, skipContextMarkup } = this;
    let blockParsers = this.blockParsers.slice(), leafBlockParsers = this.leafBlockParsers.slice(), blockNames = this.blockNames.slice(), inlineParsers = this.inlineParsers.slice(), inlineNames = this.inlineNames.slice(), endLeafBlock = this.endLeafBlock.slice(), wrappers = this.wrappers;
    if (nonEmpty(config.defineNodes)) {
      skipContextMarkup = Object.assign({}, skipContextMarkup);
      let nodeTypes2 = nodeSet.types.slice(), styles;
      for (let s of config.defineNodes) {
        let { name: name2, block, composite, style } = typeof s == "string" ? { name: s } : s;
        if (nodeTypes2.some((t2) => t2.name == name2))
          continue;
        if (composite)
          skipContextMarkup[nodeTypes2.length] = (bl, cx, line) => composite(cx, line, bl.value);
        let id = nodeTypes2.length;
        let group = composite ? ["Block", "BlockContext"] : !block ? void 0 : id >= Type.ATXHeading1 && id <= Type.SetextHeading2 ? ["Block", "LeafBlock", "Heading"] : ["Block", "LeafBlock"];
        nodeTypes2.push(NodeType.define({
          id,
          name: name2,
          props: group && [[NodeProp.group, group]]
        }));
        if (style) {
          if (!styles)
            styles = {};
          if (Array.isArray(style) || style instanceof Tag)
            styles[name2] = style;
          else
            Object.assign(styles, style);
        }
      }
      nodeSet = new NodeSet(nodeTypes2);
      if (styles)
        nodeSet = nodeSet.extend(styleTags(styles));
    }
    if (nonEmpty(config.props))
      nodeSet = nodeSet.extend(...config.props);
    if (nonEmpty(config.remove)) {
      for (let rm of config.remove) {
        let block = this.blockNames.indexOf(rm), inline = this.inlineNames.indexOf(rm);
        if (block > -1)
          blockParsers[block] = leafBlockParsers[block] = void 0;
        if (inline > -1)
          inlineParsers[inline] = void 0;
      }
    }
    if (nonEmpty(config.parseBlock)) {
      for (let spec2 of config.parseBlock) {
        let found = blockNames.indexOf(spec2.name);
        if (found > -1) {
          blockParsers[found] = spec2.parse;
          leafBlockParsers[found] = spec2.leaf;
        } else {
          let pos = spec2.before ? findName(blockNames, spec2.before) : spec2.after ? findName(blockNames, spec2.after) + 1 : blockNames.length - 1;
          blockParsers.splice(pos, 0, spec2.parse);
          leafBlockParsers.splice(pos, 0, spec2.leaf);
          blockNames.splice(pos, 0, spec2.name);
        }
        if (spec2.endLeaf)
          endLeafBlock.push(spec2.endLeaf);
      }
    }
    if (nonEmpty(config.parseInline)) {
      for (let spec2 of config.parseInline) {
        let found = inlineNames.indexOf(spec2.name);
        if (found > -1) {
          inlineParsers[found] = spec2.parse;
        } else {
          let pos = spec2.before ? findName(inlineNames, spec2.before) : spec2.after ? findName(inlineNames, spec2.after) + 1 : inlineNames.length - 1;
          inlineParsers.splice(pos, 0, spec2.parse);
          inlineNames.splice(pos, 0, spec2.name);
        }
      }
    }
    if (config.wrap)
      wrappers = wrappers.concat(config.wrap);
    return new _MarkdownParser(nodeSet, blockParsers, leafBlockParsers, blockNames, endLeafBlock, skipContextMarkup, inlineParsers, inlineNames, wrappers);
  }
  /**
  @internal
  */
  getNodeType(name2) {
    let found = this.nodeTypes[name2];
    if (found == null)
      throw new RangeError(`Unknown node type '${name2}'`);
    return found;
  }
  /**
  Parse the given piece of inline text at the given offset,
  returning an array of [`Element`](#Element) objects representing
  the inline content.
  */
  parseInline(text, offset) {
    let cx = new InlineContext(this, text, offset);
    outer: for (let pos = offset; pos < cx.end; ) {
      let next = cx.char(pos);
      for (let token of this.inlineParsers)
        if (token) {
          let result = token(cx, next, pos);
          if (result >= 0) {
            pos = result;
            continue outer;
          }
        }
      pos++;
    }
    return cx.resolveMarkers(0);
  }
};
function nonEmpty(a) {
  return a != null && a.length > 0;
}
function resolveConfig(spec) {
  if (!Array.isArray(spec))
    return spec;
  if (spec.length == 0)
    return null;
  let conf = resolveConfig(spec[0]);
  if (spec.length == 1)
    return conf;
  let rest = resolveConfig(spec.slice(1));
  if (!rest || !conf)
    return conf || rest;
  let conc = (a, b) => (a || none).concat(b || none);
  let wrapA = conf.wrap, wrapB = rest.wrap;
  return {
    props: conc(conf.props, rest.props),
    defineNodes: conc(conf.defineNodes, rest.defineNodes),
    parseBlock: conc(conf.parseBlock, rest.parseBlock),
    parseInline: conc(conf.parseInline, rest.parseInline),
    remove: conc(conf.remove, rest.remove),
    wrap: !wrapA ? wrapB : !wrapB ? wrapA : (inner, input, fragments, ranges) => wrapA(wrapB(inner, input, fragments, ranges), input, fragments, ranges)
  };
}
function findName(names, name2) {
  let found = names.indexOf(name2);
  if (found < 0)
    throw new RangeError(`Position specified relative to unknown parser ${name2}`);
  return found;
}
var nodeTypes = [NodeType.none];
for (let i = 1, name2; name2 = Type[i]; i++) {
  nodeTypes[i] = NodeType.define({
    id: i,
    name: name2,
    props: i >= Type.Escape ? [] : [[NodeProp.group, i in DefaultSkipMarkup ? ["Block", "BlockContext"] : ["Block", "LeafBlock"]]],
    top: name2 == "Document"
  });
}
var none = [];
var Buffer2 = class {
  constructor(nodeSet) {
    this.nodeSet = nodeSet;
    this.content = [];
    this.nodes = [];
  }
  write(type, from, to, children = 0) {
    this.content.push(type, from, to, 4 + children * 4);
    return this;
  }
  writeElements(elts, offset = 0) {
    for (let e of elts)
      e.writeTo(this, offset);
    return this;
  }
  finish(type, length) {
    return Tree.build({
      buffer: this.content,
      nodeSet: this.nodeSet,
      reused: this.nodes,
      topID: type,
      length
    });
  }
};
var Element2 = class {
  /**
  @internal
  */
  constructor(type, from, to, children = none) {
    this.type = type;
    this.from = from;
    this.to = to;
    this.children = children;
  }
  /**
  @internal
  */
  writeTo(buf, offset) {
    let startOff = buf.content.length;
    buf.writeElements(this.children, offset);
    buf.content.push(this.type, this.from + offset, this.to + offset, buf.content.length + 4 - startOff);
  }
  /**
  @internal
  */
  toTree(nodeSet) {
    return new Buffer2(nodeSet).writeElements(this.children, -this.from).finish(this.type, this.to - this.from);
  }
};
var TreeElement = class {
  constructor(tree, from) {
    this.tree = tree;
    this.from = from;
  }
  get to() {
    return this.from + this.tree.length;
  }
  get type() {
    return this.tree.type.id;
  }
  get children() {
    return none;
  }
  writeTo(buf, offset) {
    buf.nodes.push(this.tree);
    buf.content.push(buf.nodes.length - 1, this.from + offset, this.to + offset, -1);
  }
  toTree() {
    return this.tree;
  }
};
function elt(type, from, to, children) {
  return new Element2(type, from, to, children);
}
var EmphasisUnderscore = { resolve: "Emphasis", mark: "EmphasisMark" };
var EmphasisAsterisk = { resolve: "Emphasis", mark: "EmphasisMark" };
var LinkStart = {};
var ImageStart = {};
var InlineDelimiter = class {
  constructor(type, from, to, side, size = to - from) {
    this.type = type;
    this.from = from;
    this.to = to;
    this.side = side;
    this.size = size;
  }
};
var Escapable = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";
var Punctuation = /[!"#$%&'()*+,\-.\/:;<=>?@\[\\\]^_`{|}~\xA1\u2010-\u2027]/;
try {
  Punctuation = new RegExp("[\\p{S}|\\p{P}]", "u");
} catch (_) {
}
var DefaultInline = {
  Escape(cx, next, start) {
    if (next != 92 || start == cx.end - 1)
      return -1;
    let escaped = cx.char(start + 1);
    for (let i = 0; i < Escapable.length; i++)
      if (Escapable.charCodeAt(i) == escaped)
        return cx.append(elt(Type.Escape, start, start + 2));
    return -1;
  },
  Entity(cx, next, start) {
    if (next != 38)
      return -1;
    let m = /^(?:#\d+|#x[a-f\d]+|\w+);/i.exec(cx.slice(start + 1, start + 31));
    return m ? cx.append(elt(Type.Entity, start, start + 1 + m[0].length)) : -1;
  },
  InlineCode(cx, next, start) {
    if (next != 96 || start && cx.char(start - 1) == 96)
      return -1;
    let pos = start + 1;
    while (pos < cx.end && cx.char(pos) == 96)
      pos++;
    let size = pos - start, curSize = 0;
    for (; pos < cx.end; pos++) {
      if (cx.char(pos) == 96) {
        curSize++;
        if (curSize == size && cx.char(pos + 1) != 96)
          return cx.append(elt(Type.InlineCode, start, pos + 1, [
            elt(Type.CodeMark, start, start + size),
            elt(Type.CodeMark, pos + 1 - size, pos + 1)
          ]));
      } else {
        curSize = 0;
      }
    }
    return -1;
  },
  HTMLTag(cx, next, start) {
    if (next != 60 || start == cx.end - 1)
      return -1;
    let after = cx.slice(start + 1, cx.end);
    let url = /^(?:[a-z][-\w+.]+:[^\s>]+|[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*)>/i.exec(after);
    if (url) {
      return cx.append(elt(Type.Autolink, start, start + 1 + url[0].length, [
        elt(Type.LinkMark, start, start + 1),
        // url[0] includes the closing bracket, so exclude it from this slice
        elt(Type.URL, start + 1, start + url[0].length),
        elt(Type.LinkMark, start + url[0].length, start + 1 + url[0].length)
      ]));
    }
    let comment2 = /^!--(?:-?>|[^]*?-->)/.exec(after);
    if (comment2)
      return cx.append(elt(Type.Comment, start, start + 1 + comment2[0].length));
    let procInst = /^\?[^]*?\?>/.exec(after);
    if (procInst)
      return cx.append(elt(Type.ProcessingInstruction, start, start + 1 + procInst[0].length));
    let m = /^(?:![A-Z][^]*?>|!\[CDATA\[[^]*?\]\]>|\/[a-zA-Z][\w-]*\s*>|[a-zA-Z][\w-]*(\s+[a-zA-Z:_][\w-.:]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)*\s*\/?>)/.exec(after);
    if (!m)
      return -1;
    return cx.append(elt(Type.HTMLTag, start, start + 1 + m[0].length));
  },
  Emphasis(cx, next, start) {
    if (next != 95 && next != 42)
      return -1;
    let pos = start + 1;
    while (cx.char(pos) == next)
      pos++;
    let before = cx.slice(start - 1, start), after = cx.slice(pos, pos + 1);
    let pBefore = Punctuation.test(before), pAfter = Punctuation.test(after);
    let sBefore = /\s|^$/.test(before), sAfter = /\s|^$/.test(after);
    let leftFlanking = !sAfter && (!pAfter || sBefore || pBefore);
    let rightFlanking = !sBefore && (!pBefore || sAfter || pAfter);
    let canOpen = leftFlanking && (next == 42 || !rightFlanking || pBefore);
    let canClose = rightFlanking && (next == 42 || !leftFlanking || pAfter);
    return cx.append(new InlineDelimiter(next == 95 ? EmphasisUnderscore : EmphasisAsterisk, start, pos, (canOpen ? 1 : 0) | (canClose ? 2 : 0)));
  },
  HardBreak(cx, next, start) {
    if (next == 92 && cx.char(start + 1) == 10)
      return cx.append(elt(Type.HardBreak, start, start + 2));
    if (next == 32) {
      let pos = start + 1;
      while (cx.char(pos) == 32)
        pos++;
      if (cx.char(pos) == 10 && pos >= start + 2)
        return cx.append(elt(Type.HardBreak, start, pos + 1));
    }
    return -1;
  },
  Link(cx, next, start) {
    return next == 91 ? cx.append(new InlineDelimiter(
      LinkStart,
      start,
      start + 1,
      1
      /* Mark.Open */
    )) : -1;
  },
  Image(cx, next, start) {
    return next == 33 && cx.char(start + 1) == 91 ? cx.append(new InlineDelimiter(
      ImageStart,
      start,
      start + 2,
      1
      /* Mark.Open */
    )) : -1;
  },
  LinkEnd(cx, next, start) {
    if (next != 93)
      return -1;
    for (let i = cx.parts.length - 1; i >= 0; i--) {
      let part = cx.parts[i];
      if (part instanceof InlineDelimiter && (part.type == LinkStart || part.type == ImageStart)) {
        if (!part.side || cx.skipSpace(part.to) == start && !/[(\[]/.test(cx.slice(start + 1, start + 2))) {
          cx.parts[i] = null;
          return -1;
        }
        let content2 = cx.takeContent(i);
        let link = cx.parts[i] = finishLink(cx, content2, part.type == LinkStart ? Type.Link : Type.Image, part.from, start + 1);
        if (part.type == LinkStart)
          for (let j = 0; j < i; j++) {
            let p = cx.parts[j];
            if (p instanceof InlineDelimiter && p.type == LinkStart)
              p.side = 0;
          }
        return link.to;
      }
    }
    return -1;
  }
};
function finishLink(cx, content2, type, start, startPos) {
  let { text } = cx, next = cx.char(startPos), endPos = startPos;
  content2.unshift(elt(Type.LinkMark, start, start + (type == Type.Image ? 2 : 1)));
  content2.push(elt(Type.LinkMark, startPos - 1, startPos));
  if (next == 40) {
    let pos = cx.skipSpace(startPos + 1);
    let dest = parseURL(text, pos - cx.offset, cx.offset), title;
    if (dest) {
      pos = cx.skipSpace(dest.to);
      if (pos != dest.to) {
        title = parseLinkTitle(text, pos - cx.offset, cx.offset);
        if (title)
          pos = cx.skipSpace(title.to);
      }
    }
    if (cx.char(pos) == 41) {
      content2.push(elt(Type.LinkMark, startPos, startPos + 1));
      endPos = pos + 1;
      if (dest)
        content2.push(dest);
      if (title)
        content2.push(title);
      content2.push(elt(Type.LinkMark, pos, endPos));
    }
  } else if (next == 91) {
    let label = parseLinkLabel(text, startPos - cx.offset, cx.offset, false);
    if (label) {
      content2.push(label);
      endPos = label.to;
    }
  }
  return elt(type, start, endPos, content2);
}
function parseURL(text, start, offset) {
  let next = text.charCodeAt(start);
  if (next == 60) {
    for (let pos = start + 1, esc = false; pos < text.length; pos++) {
      let ch = text.charCodeAt(pos);
      if (ch == 62 && !esc)
        return elt(Type.URL, start + offset, pos + 1 + offset);
      if (ch == 60 && !esc || ch == 10)
        return false;
      esc = ch == 92;
    }
    return null;
  } else {
    let depth = 0, pos = start;
    for (let escaped = false; pos < text.length; pos++) {
      let ch = text.charCodeAt(pos);
      if (space(ch)) {
        break;
      } else if (escaped) {
        escaped = false;
      } else if (ch == 40) {
        depth++;
      } else if (ch == 41) {
        if (!depth)
          break;
        depth--;
      } else if (ch == 92) {
        escaped = true;
      }
    }
    return pos > start ? elt(Type.URL, start + offset, pos + offset) : pos == text.length ? null : false;
  }
}
function parseLinkTitle(text, start, offset) {
  let next = text.charCodeAt(start);
  if (next != 39 && next != 34 && next != 40)
    return false;
  let end = next == 40 ? 41 : next;
  for (let pos = start + 1, escaped = false; pos < text.length; pos++) {
    let ch = text.charCodeAt(pos);
    if (escaped)
      escaped = false;
    else if (ch == end)
      return elt(Type.LinkTitle, start + offset, pos + 1 + offset);
    else if (ch == 92)
      escaped = true;
  }
  return null;
}
function parseLinkLabel(text, start, offset, requireNonWS) {
  for (let escaped = false, pos = start + 1, end = Math.min(text.length, pos + 1e3); pos < end; pos++) {
    let ch = text.charCodeAt(pos);
    if (escaped)
      escaped = false;
    else if (ch == 93)
      return requireNonWS ? false : elt(Type.LinkLabel, start + offset, pos + 1 + offset);
    else {
      if (requireNonWS && !space(ch))
        requireNonWS = false;
      if (ch == 91)
        return false;
      else if (ch == 92)
        escaped = true;
    }
  }
  return null;
}
var InlineContext = class {
  /**
  @internal
  */
  constructor(parser2, text, offset) {
    this.parser = parser2;
    this.text = text;
    this.offset = offset;
    this.parts = [];
  }
  /**
  Get the character code at the given (document-relative)
  position.
  */
  char(pos) {
    return pos >= this.end ? -1 : this.text.charCodeAt(pos - this.offset);
  }
  /**
  The position of the end of this inline section.
  */
  get end() {
    return this.offset + this.text.length;
  }
  /**
  Get a substring of this inline section. Again uses
  document-relative positions.
  */
  slice(from, to) {
    return this.text.slice(from - this.offset, to - this.offset);
  }
  /**
  @internal
  */
  append(elt2) {
    this.parts.push(elt2);
    return elt2.to;
  }
  /**
  Add a [delimiter](#DelimiterType) at this given position. `open`
  and `close` indicate whether this delimiter is opening, closing,
  or both. Returns the end of the delimiter, for convenient
  returning from [parse functions](#InlineParser.parse).
  */
  addDelimiter(type, from, to, open, close) {
    return this.append(new InlineDelimiter(type, from, to, (open ? 1 : 0) | (close ? 2 : 0)));
  }
  /**
  Returns true when there is an unmatched link or image opening
  token before the current position.
  */
  get hasOpenLink() {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      let part = this.parts[i];
      if (part instanceof InlineDelimiter && (part.type == LinkStart || part.type == ImageStart))
        return true;
    }
    return false;
  }
  /**
  Add an inline element. Returns the end of the element.
  */
  addElement(elt2) {
    return this.append(elt2);
  }
  /**
  Resolve markers between this.parts.length and from, wrapping matched markers in the
  appropriate node and updating the content of this.parts. @internal
  */
  resolveMarkers(from) {
    for (let i = from; i < this.parts.length; i++) {
      let close = this.parts[i];
      if (!(close instanceof InlineDelimiter && close.type.resolve && close.side & 2))
        continue;
      let emp = close.type == EmphasisUnderscore || close.type == EmphasisAsterisk;
      let closeSize = close.to - close.from;
      let open, j = i - 1;
      for (; j >= from; j--) {
        let part = this.parts[j];
        if (part instanceof InlineDelimiter && part.side & 1 && part.type == close.type && // Ignore emphasis delimiters where the character count doesn't match
        !(emp && (close.side & 1 || part.side & 2) && (part.size + close.size) % 3 == 0 && (part.size % 3 || close.size % 3))) {
          open = part;
          break;
        }
      }
      if (!open)
        continue;
      let type = close.type.resolve, content2 = [];
      let start = open.from, end = close.to;
      if (emp) {
        let size = Math.min(2, open.to - open.from, closeSize);
        start = open.to - size;
        end = close.from + size;
        type = size == 1 ? "Emphasis" : "StrongEmphasis";
      }
      if (open.type.mark)
        content2.push(this.elt(open.type.mark, start, open.to));
      for (let k = j + 1; k < i; k++) {
        if (this.parts[k] instanceof Element2)
          content2.push(this.parts[k]);
        this.parts[k] = null;
      }
      if (close.type.mark)
        content2.push(this.elt(close.type.mark, close.from, end));
      let element = this.elt(type, start, end, content2);
      this.parts[j] = emp && open.from != start ? new InlineDelimiter(open.type, open.from, start, open.side, open.size) : null;
      let keep = this.parts[i] = emp && close.to != end ? new InlineDelimiter(close.type, end, close.to, close.side, close.size) : null;
      if (keep)
        this.parts.splice(i, 0, element);
      else
        this.parts[i] = element;
    }
    let result = [];
    for (let i = from; i < this.parts.length; i++) {
      let part = this.parts[i];
      if (part instanceof Element2)
        result.push(part);
    }
    return result;
  }
  /**
  Find an opening delimiter of the given type. Returns `null` if
  no delimiter is found, or an index that can be passed to
  [`takeContent`](#InlineContext.takeContent) otherwise.
  */
  findOpeningDelimiter(type) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      let part = this.parts[i];
      if (part instanceof InlineDelimiter && part.type == type && part.side & 1)
        return i;
    }
    return null;
  }
  /**
  Remove all inline elements and delimiters starting from the
  given index (which you should get from
  [`findOpeningDelimiter`](#InlineContext.findOpeningDelimiter),
  resolve delimiters inside of them, and return them as an array
  of elements.
  */
  takeContent(startIndex) {
    let content2 = this.resolveMarkers(startIndex);
    this.parts.length = startIndex;
    return content2;
  }
  /**
  Return the delimiter at the given index. Mostly useful to get
  additional info out of a delimiter index returned by
  [`findOpeningDelimiter`](#InlineContext.findOpeningDelimiter).
  Returns null if there is no delimiter at this index.
  */
  getDelimiterAt(index) {
    let part = this.parts[index];
    return part instanceof InlineDelimiter ? part : null;
  }
  /**
  Skip space after the given (document) position, returning either
  the position of the next non-space character or the end of the
  section.
  */
  skipSpace(from) {
    return skipSpace(this.text, from - this.offset) + this.offset;
  }
  elt(type, from, to, children) {
    if (typeof type == "string")
      return elt(this.parser.getNodeType(type), from, to, children);
    return new TreeElement(type, from);
  }
};
InlineContext.linkStart = LinkStart;
InlineContext.imageStart = ImageStart;
InlineContext.emphasisAsterisk = EmphasisAsterisk;
InlineContext.emphasisUnderscore = EmphasisUnderscore;
function injectMarks(elements, marks) {
  if (!marks.length)
    return elements;
  if (!elements.length)
    return marks;
  let elts = elements.slice(), eI = 0;
  for (let mark of marks) {
    while (eI < elts.length && elts[eI].to < mark.to)
      eI++;
    if (eI < elts.length && elts[eI].from < mark.from) {
      let e = elts[eI];
      if (e instanceof Element2)
        elts[eI] = new Element2(e.type, e.from, e.to, injectMarks(e.children, [mark]));
    } else {
      elts.splice(eI++, 0, mark);
    }
  }
  return elts;
}
function findBlankLine(from, to, input) {
  for (let pos = to, inBlank = false; pos > from; ) {
    let start = Math.max(from, pos - 256);
    let chunk = input.read(start, pos);
    for (let i = chunk.length - 1; i >= 0; i--) {
      let ch = chunk.charCodeAt(i);
      if (ch == 10) {
        if (inBlank)
          return start + i;
        inBlank = true;
      } else if (!space(ch) && ch != 62) {
        inBlank = false;
      }
    }
    pos = start;
  }
  return from;
}
var NotLast = [Type.CodeBlock, Type.ListItem, Type.OrderedList, Type.BulletList];
var FragmentCursor = class {
  constructor(fragments, input) {
    this.fragments = fragments;
    this.input = input;
    this.i = 0;
    this.fragment = null;
    this.fragmentEnd = -1;
    this.cursor = null;
    if (fragments.length)
      this.fragment = fragments[this.i++];
  }
  nextFragment() {
    this.fragment = this.i < this.fragments.length ? this.fragments[this.i++] : null;
    this.cursor = null;
    this.fragmentEnd = -1;
  }
  moveTo(pos, lineStart) {
    while (this.fragment && this.fragment.to <= pos)
      this.nextFragment();
    if (!this.fragment || this.fragment.from > (pos ? pos - 1 : 0))
      return false;
    if (this.fragmentEnd < 0)
      this.fragmentEnd = this.fragment.openEnd ? findBlankLine(this.fragment.from, this.fragment.to, this.input) : this.fragment.to;
    let c = this.cursor;
    if (!c) {
      c = this.cursor = this.fragment.tree.cursor(IterMode.IncludeAnonymous | IterMode.IgnoreMounts);
      c.firstChild();
    }
    let rPos = pos + this.fragment.offset;
    while (c.to <= rPos)
      if (!c.parent())
        return false;
    for (; ; ) {
      if (c.from >= rPos)
        return this.fragment.from <= lineStart;
      if (!c.childAfter(rPos))
        return false;
    }
  }
  matches(hash) {
    let tree = this.cursor.tree;
    while (tree && tree.type.isAnonymous && tree.children[0] instanceof Tree)
      tree = tree.children[0];
    return tree && tree.prop(NodeProp.contextHash) == hash;
  }
  takeNodes(cx) {
    let cur = this.cursor, off = this.fragment.offset, fragEnd = this.fragmentEnd - (this.fragment.openEnd ? 1 : 0);
    let start = cx.absoluteLineStart, end = start, blockI = cx.block.children.length;
    let maxAnonSize = cx.lineStart - cx.block.from >> 2;
    let prevEnd = end, prevI = blockI;
    scan: for (; ; ) {
      if (cur.to - off > Math.min(fragEnd, cx.to) || cur.type.isAnonymous && cur.tree && (cur.to - cur.from > maxAnonSize || !canStopAfterLastChild(cur.tree))) {
        if (cur.type.isAnonymous && cur.firstChild())
          continue;
        break;
      }
      let pos = toRelative(cur.from - off, cx.ranges);
      if (cur.to - off <= cx.ranges[cx.rangeI].to) {
        cx.addNode(cur.tree, pos);
      } else {
        let dummy = new Tree(cx.parser.nodeSet.types[Type.Paragraph], [], [], 0, cx.block.hashProp);
        cx.reusePlaceholders.set(dummy, cur.tree);
        cx.addNode(dummy, pos);
      }
      if (cur.type.isAnonymous || cur.type.is("Block")) {
        if (cur.type.isAnonymous || NotLast.indexOf(cur.type.id) < 0) {
          end = prevEnd = cur.to - off;
          blockI = prevI = cx.block.children.length;
        } else {
          end = prevEnd;
          blockI = prevI;
          if (cur.type.id == Type.ListItem) {
            prevEnd = cur.to - off;
            prevI = cx.block.children.length;
          }
        }
      }
      for (; ; ) {
        if (cur.nextSibling())
          continue scan;
        if (!cur.parent() || !cur.type.isAnonymous)
          break scan;
      }
    }
    while (cx.block.children.length > blockI) {
      cx.block.children.pop();
      cx.block.positions.pop();
    }
    return end - start;
  }
};
function canStopAfterLastChild(tree) {
  while (tree.type.isAnonymous) {
    let last = tree.children[tree.children.length - 1];
    if (last instanceof Tree)
      tree = last;
    else
      return false;
  }
  return tree.type.is("Block") && NotLast.indexOf(tree.type.id) < 0;
}
function toRelative(abs, ranges) {
  let pos = abs;
  for (let i = 1; i < ranges.length; i++) {
    let gapFrom = ranges[i - 1].to, gapTo = ranges[i].from;
    if (gapFrom < abs)
      pos -= gapTo - gapFrom;
  }
  return pos;
}
var markdownHighlighting = styleTags({
  "Blockquote/...": tags.quote,
  HorizontalRule: tags.contentSeparator,
  "ATXHeading1/... SetextHeading1/...": tags.heading1,
  "ATXHeading2/... SetextHeading2/...": tags.heading2,
  "ATXHeading3/...": tags.heading3,
  "ATXHeading4/...": tags.heading4,
  "ATXHeading5/...": tags.heading5,
  "ATXHeading6/...": tags.heading6,
  "Comment CommentBlock": tags.comment,
  Escape: tags.escape,
  Entity: tags.character,
  "Emphasis/...": tags.emphasis,
  "StrongEmphasis/...": tags.strong,
  "Link/... Image/...": tags.link,
  "OrderedList/... BulletList/...": tags.list,
  "BlockQuote/...": tags.quote,
  "InlineCode CodeText": tags.monospace,
  "URL Autolink": tags.url,
  "HeaderMark HardBreak QuoteMark ListMark LinkMark EmphasisMark CodeMark": tags.processingInstruction,
  "CodeInfo LinkLabel": tags.labelName,
  LinkTitle: tags.string,
  Paragraph: tags.content
});
var parser = new MarkdownParser(new NodeSet(nodeTypes).extend(markdownHighlighting), Object.keys(DefaultBlockParsers).map((n) => DefaultBlockParsers[n]), Object.keys(DefaultBlockParsers).map((n) => DefaultLeafBlocks[n]), Object.keys(DefaultBlockParsers), DefaultEndLeaf, DefaultSkipMarkup, Object.keys(DefaultInline).map((n) => DefaultInline[n]), Object.keys(DefaultInline), []);
var StrikethroughDelim = { resolve: "Strikethrough", mark: "StrikethroughMark" };
var Strikethrough = {
  defineNodes: [{
    name: "Strikethrough",
    style: { "Strikethrough/...": tags.strikethrough }
  }, {
    name: "StrikethroughMark",
    style: tags.processingInstruction
  }],
  parseInline: [{
    name: "Strikethrough",
    parse(cx, next, pos) {
      if (next != 126 || cx.char(pos + 1) != 126 || cx.char(pos + 2) == 126)
        return -1;
      let before = cx.slice(pos - 1, pos), after = cx.slice(pos + 2, pos + 3);
      let sBefore = /\s|^$/.test(before), sAfter = /\s|^$/.test(after);
      let pBefore = Punctuation.test(before), pAfter = Punctuation.test(after);
      return cx.addDelimiter(StrikethroughDelim, pos, pos + 2, !sAfter && (!pAfter || sBefore || pBefore), !sBefore && (!pBefore || sAfter || pAfter));
    },
    after: "Emphasis"
  }]
};
function parseRow(cx, line, startI = 0, elts, offset = 0) {
  let count = 0, first = true, cellStart = -1, cellEnd = -1, esc = false;
  let parseCell = () => {
    elts.push(cx.elt("TableCell", offset + cellStart, offset + cellEnd, cx.parser.parseInline(line.slice(cellStart, cellEnd), offset + cellStart)));
  };
  for (let i = startI; i < line.length; i++) {
    let next = line.charCodeAt(i);
    if (next == 124 && !esc) {
      if (!first || cellStart > -1)
        count++;
      first = false;
      if (elts) {
        if (cellStart > -1)
          parseCell();
        elts.push(cx.elt("TableDelimiter", i + offset, i + offset + 1));
      }
      cellStart = cellEnd = -1;
    } else if (esc || next != 32 && next != 9) {
      if (cellStart < 0)
        cellStart = i;
      cellEnd = i + 1;
    }
    esc = !esc && next == 92;
  }
  if (cellStart > -1) {
    count++;
    if (elts)
      parseCell();
  }
  return count;
}
function hasPipe(str, start) {
  for (let i = start; i < str.length; i++) {
    let next = str.charCodeAt(i);
    if (next == 124)
      return true;
    if (next == 92)
      i++;
  }
  return false;
}
var delimiterLine = /^[>\s]*\|?(\s*:?-+:?\s*\|)+(\s*:?-+:?\s*)?$/;
var TableParser = class {
  constructor() {
    this.rows = null;
  }
  nextLine(cx, line, leaf) {
    if (this.rows == null) {
      this.rows = false;
      let lineText;
      if ((line.next == 45 || line.next == 58 || line.next == 124) && delimiterLine.test(lineText = line.text.slice(line.pos))) {
        let firstRow = [], firstCount = parseRow(cx, leaf.content, 0, firstRow, leaf.start);
        if (firstCount == parseRow(cx, lineText, 0))
          this.rows = [
            cx.elt("TableHeader", leaf.start, leaf.start + leaf.content.length, firstRow),
            cx.elt("TableDelimiter", cx.lineStart + line.pos, cx.lineStart + line.text.length)
          ];
      }
    } else if (this.rows) {
      let content2 = [];
      parseRow(cx, line.text, line.pos, content2, cx.lineStart);
      this.rows.push(cx.elt("TableRow", cx.lineStart + line.pos, cx.lineStart + line.text.length, content2));
    }
    return false;
  }
  finish(cx, leaf) {
    if (!this.rows)
      return false;
    cx.addLeafElement(leaf, cx.elt("Table", leaf.start, leaf.start + leaf.content.length, this.rows));
    return true;
  }
};
var Table = {
  defineNodes: [
    { name: "Table", block: true },
    { name: "TableHeader", style: { "TableHeader/...": tags.heading } },
    "TableRow",
    { name: "TableCell", style: tags.content },
    { name: "TableDelimiter", style: tags.processingInstruction }
  ],
  parseBlock: [{
    name: "Table",
    leaf(_, leaf) {
      return hasPipe(leaf.content, 0) ? new TableParser() : null;
    },
    endLeaf(cx, line, leaf) {
      if (leaf.parsers.some((p) => p instanceof TableParser) || !hasPipe(line.text, line.basePos))
        return false;
      let next = cx.peekLine();
      return delimiterLine.test(next) && parseRow(cx, line.text, line.basePos) == parseRow(cx, next, line.basePos);
    },
    before: "SetextHeading"
  }]
};
var TaskParser = class {
  nextLine() {
    return false;
  }
  finish(cx, leaf) {
    cx.addLeafElement(leaf, cx.elt("Task", leaf.start, leaf.start + leaf.content.length, [
      cx.elt("TaskMarker", leaf.start, leaf.start + 3),
      ...cx.parser.parseInline(leaf.content.slice(3), leaf.start + 3)
    ]));
    return true;
  }
};
var TaskList = {
  defineNodes: [
    { name: "Task", block: true, style: tags.list },
    { name: "TaskMarker", style: tags.atom }
  ],
  parseBlock: [{
    name: "TaskList",
    leaf(cx, leaf) {
      return /^\[[ xX]\][ \t]/.test(leaf.content) && cx.parentType().name == "ListItem" ? new TaskParser() : null;
    },
    after: "SetextHeading"
  }]
};
function parseSubSuper(ch, node, mark) {
  return (cx, next, pos) => {
    if (next != ch || cx.char(pos + 1) == ch)
      return -1;
    let elts = [cx.elt(mark, pos, pos + 1)];
    for (let i = pos + 1; i < cx.end; i++) {
      let next2 = cx.char(i);
      if (next2 == ch)
        return cx.addElement(cx.elt(node, pos, i + 1, elts.concat(cx.elt(mark, i, i + 1))));
      if (next2 == 92)
        elts.push(cx.elt("Escape", i, i++ + 2));
      if (space(next2))
        break;
    }
    return -1;
  };
}
var Superscript = {
  defineNodes: [
    { name: "Superscript", style: tags.special(tags.content) },
    { name: "SuperscriptMark", style: tags.processingInstruction }
  ],
  parseInline: [{
    name: "Superscript",
    parse: parseSubSuper(94, "Superscript", "SuperscriptMark")
  }]
};
var Subscript = {
  defineNodes: [
    { name: "Subscript", style: tags.special(tags.content) },
    { name: "SubscriptMark", style: tags.processingInstruction }
  ],
  parseInline: [{
    name: "Subscript",
    parse: parseSubSuper(126, "Subscript", "SubscriptMark")
  }]
};
var Emoji = {
  defineNodes: [{ name: "Emoji", style: tags.character }],
  parseInline: [{
    name: "Emoji",
    parse(cx, next, pos) {
      let match;
      if (next != 58 || !(match = /^[a-zA-Z_0-9]+:/.exec(cx.slice(pos + 1, cx.end))))
        return -1;
      return cx.addElement(cx.elt("Emoji", pos, pos + 1 + match[0].length));
    }
  }]
};

// main.ts
var import_obsidian3 = require("obsidian");

// callouts.ts
var import_view = require("@codemirror/view");
var import_obsidian2 = require("obsidian");

// markdown-text.ts
var LINE_ENDING = /\r\n|\r|\n/g;
function columns(text) {
  let width = 0;
  for (const char of text) {
    width += char === "	" ? 4 - width % 4 : 1;
  }
  return width;
}
function stripIndent(line, width) {
  let index = 0;
  let consumed = 0;
  while (consumed < width && (line[index] === " " || line[index] === "	")) {
    consumed += line[index] === "	" ? 4 - consumed % 4 : 1;
    index++;
  }
  return " ".repeat(Math.max(0, consumed - width)) + line.slice(index);
}

// callout-source.ts
var CALLOUT_HEADER = /^>[ \t]*\[!([^\]|]+)(?:\|[^\]]*)?\][+-]?[ \t]*(.*)$/;
var QUOTE_MARK = /^[ \t]*>[ \t]?/;
var LIST_MARK = /^(?:[-+*]|\d{1,9}[.)])[ \t]+/;
function sourceCallouts(lines) {
  const text = lines.join("\n");
  const starts = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  const lineAt = (position) => {
    let low = 0;
    let high = lines.length - 1;
    while (low < high) {
      const middle = low + high + 1 >> 1;
      if (starts[middle] <= position) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  const callouts = [];
  parser.parse(text).iterate({
    enter: ({ name: name2, node }) => {
      if (name2 !== "Blockquote") return;
      const first = lineAt(node.from);
      const header = CALLOUT_HEADER.exec(lines[first].slice(node.from - starts[first]));
      if (!header) return;
      const containers = [];
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.name === "Blockquote" || parent.name === "ListItem") containers.unshift(parent);
      }
      const widths = containers.map((container) => container.name === "ListItem" ? columns(LIST_MARK.exec(text.slice(container.from, container.to))?.[0] ?? "") : null);
      const own = [header[0]];
      for (let index = first + 1; index <= lineAt(node.to); index++) {
        let line = lines[index];
        for (const width of widths) {
          if (width !== null) {
            line = stripIndent(line, width);
          } else if (QUOTE_MARK.test(line)) {
            line = line.replace(QUOTE_MARK, "");
          } else {
            break;
          }
        }
        own.push(/^[ \t]*>/.test(line) ? line.trimStart() : line);
      }
      callouts.push({ type: header[1].trim().toLowerCase(), title: header[2].trim(), lines: own });
    }
  });
  return callouts;
}
function matchCallout(callouts, rendered, index) {
  const target = rendered[index];
  if (!target) return null;
  if (callouts.length === rendered.length && callouts.every((callout, i) => callout.type === rendered[i].type)) {
    return callouts[index];
  }
  const same = callouts.filter((callout) => callout.type === target.type && callout.title === target.title);
  return same.length === 1 ? same[0] : null;
}
function calloutBlock(lineAt, start) {
  const block = [];
  for (let line = start, text = lineAt(line); text?.trim(); text = lineAt(++line)) block.push(text);
  const indent = columns(/^[ \t]*/.exec(block[0] ?? "")?.[0] ?? "");
  return block.map((line) => stripIndent(line, indent));
}
function trimBlankLines(lines) {
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start].trim()) start++;
  while (end > start && !lines[end - 1].trim()) end--;
  return lines.slice(start, end).join("\n");
}
function calloutMarkdown(callout, format, defaultTitle) {
  if (format === "markdown") return callout.lines.join("\n");
  const body = trimBlankLines(callout.lines.slice(1).map((line) => line.replace(/^>[ \t]?/, "")));
  if (format === "body") return body;
  return [callout.title || defaultTitle, body].filter(Boolean).join("\n");
}
var TYPE_ALIASES = [
  ["abstract", "summary", "tldr"],
  ["tip", "hint", "important"],
  ["success", "check", "done"],
  ["question", "help", "faq"],
  ["warning", "caution", "attention"],
  ["failure", "fail", "missing"],
  ["danger", "error"],
  ["quote", "cite"]
];
var CANONICAL_TYPES = new Map(TYPE_ALIASES.flatMap((names) => names.map((name2) => [name2, names[0]])));
function canonicalType(type) {
  return CANONICAL_TYPES.get(type) ?? type;
}
function parseCalloutTypes(value) {
  return new Set(value.split(/[,、，\n]/).map((name2) => name2.trim().replace(/^\[!/, "").replace(/\]$/, "").trim().toLowerCase()).filter(Boolean).map(canonicalType));
}
function calloutTypeEnabled(type, filter, types) {
  if (filter === "all" || !types.size) return true;
  return types.has(canonicalType(type.toLowerCase())) === (filter === "include");
}

// callout-text.ts
var SKIPPED = "button, script, style, svg, .callout-icon, .callout-fold, .copy-box-callout-controls, .collapse-indicator, .list-bullet, .code-block-flair, .edit-block-button, .embed-actions, .markdown-embed-link, .markdown-embed-title, .embed-title, .inline-title, .metadata-container, .frontmatter";
var SPACED = /* @__PURE__ */ new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "PRE", "TABLE", "BLOCKQUOTE", "HR"]);
var LINES = /* @__PURE__ */ new Set(["DIV", "LI", "UL", "OL", "TR", "DT", "DD", "DL", "SECTION", "ARTICLE", "DETAILS", "SUMMARY"]);
function renderedText(root, textOf) {
  let output = "";
  let breaks = 0;
  const separate = (count) => {
    breaks = Math.max(breaks, count);
  };
  const write = (text) => {
    if (!text) return;
    if (breaks) {
      output = output.replace(/ +$/, "");
      if (output) output += "\n".repeat(breaks);
      breaks = 0;
    }
    output += text;
  };
  const visit = (node, preformatted) => {
    if (node.nodeType === 3) {
      const raw = node.nodeValue ?? "";
      if (preformatted) {
        write(raw);
        return;
      }
      const text = raw.replace(/[ \t\r\n]+/g, " ");
      const atStart = breaks > 0 || !output || /[ \n\t]$/.test(output);
      write(atStart ? text.replace(/^ /, "") : text);
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node;
    if (element.matches(SKIPPED)) return;
    const known = textOf?.(element);
    if (known !== void 0) {
      separate(2);
      write(known);
      separate(2);
      return;
    }
    if (element.classList.contains("math")) {
      const block = element.classList.contains("math-block");
      const formula = element.querySelector("[data-latex]")?.getAttribute("data-latex") ?? element.textContent ?? "";
      if (block) separate(2);
      write(formula.trim());
      if (block) separate(2);
      return;
    }
    const tag = element.tagName;
    if (tag === "BR") {
      output = output.replace(/ +$/, "") + "\n";
      return;
    }
    if (tag === "INPUT") {
      if (element.classList.contains("task-list-item-checkbox")) {
        write(element.checked ? "\u2611 " : "\u2610 ");
      }
      return;
    }
    if (tag === "TR") {
      separate(1);
      Array.from(element.children).forEach((cell, index) => {
        if (index) write("	");
        cell.childNodes.forEach((child) => visit(child, preformatted));
      });
      separate(1);
      return;
    }
    const nestedList = (tag === "UL" || tag === "OL") && element.parentElement?.tagName === "LI";
    const list = (tag === "UL" || tag === "OL") && !nestedList;
    const gap = SPACED.has(tag) || list || element.classList.contains("callout") ? 2 : LINES.has(tag) ? 1 : 0;
    if (gap) separate(gap);
    if (tag === "LI" && element.parentElement?.tagName === "OL") {
      const items = Array.from(element.parentElement.children).filter((child) => child.tagName === "LI");
      write(element.parentElement.start + items.indexOf(element) + ". ");
      const only = element.querySelector(":scope > p");
      if (only) {
        element.childNodes.forEach((child) => {
          if (child === only) {
            child.childNodes.forEach((inner) => visit(inner, preformatted));
            separate(2);
          } else {
            visit(child, preformatted);
          }
        });
        separate(gap);
        return;
      }
    }
    element.childNodes.forEach((child) => visit(child, preformatted || tag === "PRE"));
    if (tag === "PRE") output = output.replace(/\n+$/, "");
    if (gap) separate(gap);
  };
  root.childNodes.forEach((child) => visit(child, false));
  return output.replace(/[ \t]+$/gm, "").replace(/^\n+|\s+$/g, "");
}

// copy-button.ts
var import_obsidian = require("obsidian");
function createIconButton(parent, cls, icon, label) {
  const button = parent.createEl("button", { cls: "copy-box-button " + cls, attr: { type: "button" } });
  (0, import_obsidian.setIcon)(button, icon);
  button.setAttribute("aria-label", label);
  (0, import_obsidian.setTooltip)(button, label);
  return button;
}
async function writeClipboard(element, text) {
  try {
    const clipboard = element.ownerDocument.defaultView?.navigator.clipboard;
    if (!clipboard) throw new Error("Clipboard unavailable");
    await clipboard.writeText(text);
    return true;
  } catch {
    new import_obsidian.Notice("\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u30AF\u30EA\u30C3\u30D7\u30DC\u30FC\u30C9\u3078\u306E\u30A2\u30AF\u30BB\u30B9\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return false;
  }
}
var CopyButton = class {
  constructor(parent, cls, label) {
    this.label = label;
    this.timer = 0;
    this.el = createIconButton(parent, cls, "copy", label);
  }
  setLabel(label) {
    if (label === this.label) return;
    this.label = label;
    if (this.timer) return;
    this.el.setAttribute("aria-label", label);
    (0, import_obsidian.setTooltip)(this.el, label);
  }
  // Show a check mark for a moment.
  showCopied() {
    const view = this.el.ownerDocument.defaultView;
    if (!view) return;
    if (this.timer) view.clearTimeout(this.timer);
    (0, import_obsidian.setIcon)(this.el, "check");
    this.el.addClass("copy-box-copied");
    this.el.setAttribute("aria-label", "\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F");
    this.timer = view.setTimeout(() => {
      this.timer = 0;
      (0, import_obsidian.setIcon)(this.el, "copy");
      this.el.removeClass("copy-box-copied");
      this.el.setAttribute("aria-label", this.label);
    }, 1500);
  }
  dispose() {
    if (this.timer) this.el.ownerDocument.defaultView?.clearTimeout(this.timer);
    this.timer = 0;
  }
};

// callouts.ts
var CALLOUT_DEFAULTS = {
  calloutEnabled: true,
  calloutFormat: "body",
  calloutVisibility: "always",
  calloutButtonStyle: "icon",
  calloutCheckmark: true,
  calloutNotice: true,
  calloutTypeFilter: "all",
  calloutTypes: "",
  calloutColor: "",
  calloutColorTypes: ""
};
var CALLOUT_FORMATS = {
  "body": "\u672C\u6587\u306E\u307F",
  "title-body": "\u30BF\u30A4\u30C8\u30EB\u3068\u672C\u6587",
  "markdown": "Markdown \u5F62\u5F0F\uFF08\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u8A18\u6CD5\u3092\u542B\u3080\uFF09",
  "plain": "\u30D7\u30EC\u30FC\u30F3\u30C6\u30AD\u30B9\u30C8\uFF08\u672C\u6587\u30FB\u8A18\u6CD5\u306A\u3057\uFF09"
};
function childWithClass(parent, cls) {
  return Array.from(parent.children).find((child) => child.classList.contains(cls)) ?? null;
}
function describeCallout(callout) {
  const title = childWithClass(callout, "callout-title");
  return {
    type: (callout.dataset.callout ?? "").toLowerCase(),
    title: (title && childWithClass(title, "callout-title-inner")?.textContent?.trim()) ?? ""
  };
}
function ownCallouts(root) {
  return Array.from(root.querySelectorAll(".callout")).filter((callout) => {
    const embed = callout.closest(".internal-embed");
    return !embed || embed === root || !root.contains(embed);
  });
}
var CalloutCopyControl = class extends import_obsidian2.MarkdownRenderChild {
  constructor(callout, owner, section) {
    super(callout);
    this.callout = callout;
    this.owner = owner;
    this.section = section;
    this.controls = null;
    this.button = null;
  }
  onload() {
    this.owner.controls.set(this.callout, this);
    this.applySettings();
  }
  onunload() {
    this.removeButton();
    this.setColor("");
    if (this.owner.controls.get(this.callout) === this) this.owner.controls.delete(this.callout);
  }
  removeButton() {
    this.button?.dispose();
    this.controls?.remove();
    this.button = this.controls = null;
  }
  // Obsidian and themes read --callout-color; styles.css covers themes that expect another format.
  setColor(color) {
    const { classList, style } = this.callout;
    if (!color && !classList.contains("copy-box-callout-colored")) return;
    classList.toggle("copy-box-callout-colored", Boolean(color));
    for (const name2 of ["--callout-color", "--copy-box-callout-color"]) {
      if (color) style.setProperty(name2, color);
      else style.removeProperty(name2);
    }
  }
  applySettings() {
    const { settings } = this.owner.plugin;
    const type = this.callout.dataset.callout ?? "";
    this.setColor(this.owner.colorEnabled(type) ? settings.calloutColor : "");
    if (!settings.calloutEnabled || settings.calloutVisibility === "hidden" || !this.owner.typeEnabled(type)) {
      this.removeButton();
      return;
    }
    if (!this.button || !this.controls) this.addButton();
    if (!this.button || !this.controls) return;
    this.button.setLabel("\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u3092\u30B3\u30D4\u30FC: " + CALLOUT_FORMATS[settings.calloutFormat]);
    this.controls.classList.toggle("copy-box-callout-hover", settings.calloutVisibility === "hover");
    if (settings.calloutButtonStyle === "icon-text") this.button.el.dataset.text = "\u30B3\u30D4\u30FC";
    else delete this.button.el.dataset.text;
  }
  addButton() {
    const title = childWithClass(this.callout, "callout-title");
    if (!title) return;
    childWithClass(title, "copy-box-callout-controls")?.remove();
    this.controls = title.createDiv({ cls: "copy-box-callout-controls" });
    this.button = new CopyButton(this.controls, "copy-box-copy-button", "\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u3092\u30B3\u30D4\u30FC");
    this.controls.addEventListener("mousedown", (event) => event.preventDefault());
    this.controls.addEventListener("click", (event) => event.stopPropagation());
    this.controls.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") event.stopPropagation();
    });
    this.button.el.addEventListener("click", () => void this.copy());
  }
  async copy() {
    const { settings } = this.owner.plugin;
    const button = this.button;
    if (!button) return;
    const text = this.text(settings.calloutFormat);
    if (!text) {
      new import_obsidian2.Notice("\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306B\u30B3\u30D4\u30FC\u3059\u308B\u672C\u6587\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
      return;
    }
    if (!await writeClipboard(this.callout, text)) return;
    if (settings.calloutCheckmark && button === this.button) button.showCopied();
    if (settings.calloutNotice) new import_obsidian2.Notice("\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F");
  }
  text(format) {
    if (format === "plain") {
      const content2 = childWithClass(this.callout, "callout-content");
      return content2 ? renderedText(content2, (element) => this.owner.copyBoxText(element)) : "";
    }
    const source = this.findSource() ?? this.sourceFromHtml();
    return calloutMarkdown(source, format, describeCallout(this.callout).title);
  }
  // Reads the note when the button is pressed, so edits elsewhere in the note do not matter.
  findSource() {
    const match = (root, find) => {
      const rendered = ownCallouts(root);
      return matchCallout(find(rendered.length), rendered.map(describeCallout), rendered.indexOf(this.callout));
    };
    const widget = this.callout.closest(".cm-callout");
    const embed = this.callout.closest(".internal-embed");
    if (widget && !(embed && widget.contains(embed))) {
      const editor = widget.closest(".cm-editor");
      const view = editor && import_view.EditorView.findFromDOM(editor);
      if (!view) return null;
      const { doc } = view.state;
      const block = calloutBlock(
        (line) => line < doc.lines ? doc.line(line + 1).text : void 0,
        doc.lineAt(view.posAtDOM(widget)).number - 1
      );
      return match(widget, (count) => sourceCallouts(block).slice(0, count));
    }
    const section = this.section?.context.getSectionInfo(this.section.root);
    if (!this.section || !section) return null;
    const lines = section.text.split(LINE_ENDING).slice(section.lineStart, section.lineEnd + 1);
    return match(this.section.root, () => sourceCallouts(lines));
  }
  // Other plugins can render a callout that no note contains: rebuild its Markdown.
  sourceFromHtml() {
    const { type, title } = describeCallout(this.callout);
    const content2 = childWithClass(this.callout, "callout-content")?.cloneNode(true);
    content2?.querySelectorAll("button, .copy-box-callout-controls").forEach((element) => element.remove());
    const body = content2 ? (0, import_obsidian2.htmlToMarkdown)(content2).trim() : "";
    const { calloutFold: fold, calloutMetadata: metadata } = this.callout.dataset;
    const header = "> [!" + type + (metadata ? "|" + metadata : "") + "]" + (fold ?? "") + (title ? " " + title : "");
    return { type, title, lines: [header, ...body ? body.split("\n").map((line) => ("> " + line).trimEnd()) : []] };
  }
};
var CalloutCopy = class {
  constructor(plugin) {
    this.plugin = plugin;
    this.controls = /* @__PURE__ */ new Map();
    // Buttons added outside the post processor. No view unloads them, so they are dropped here.
    this.adopted = /* @__PURE__ */ new Set();
    this.parsedTypes = /* @__PURE__ */ new Map();
  }
  typeEnabled(type) {
    return calloutTypeEnabled(type, this.plugin.settings.calloutTypeFilter, this.typesOf("calloutTypes"));
  }
  colorEnabled(type) {
    return calloutTypeEnabled(type, "include", this.typesOf("calloutColorTypes"));
  }
  typesOf(key) {
    const value = this.plugin.settings[key];
    let parsed = this.parsedTypes.get(key);
    if (parsed?.value !== value) {
      parsed = { value, types: parseCalloutTypes(value) };
      this.parsedTypes.set(key, parsed);
    }
    return parsed.types;
  }
  copyBoxText(element) {
    if (!element.classList.contains("block-language-copybox")) return void 0;
    for (const box of this.plugin.rendered) if (box.containerEl === element) return box.copyText;
    return void 0;
  }
  process(root, context) {
    for (const control of this.adopted) {
      if (control.callout.isConnected) continue;
      control.unload();
      this.adopted.delete(control);
    }
    for (const callout of root.querySelectorAll(".callout")) {
      if (this.controls.has(callout)) continue;
      context.addChild(new CalloutCopyControl(callout, this, { root, context }));
    }
  }
  // Notes that were already open when the plugin was enabled have been rendered without it.
  attachToOpenViews() {
    this.plugin.app.workspace.iterateAllLeaves(({ view }) => {
      const missing = Array.from(view.containerEl.querySelectorAll(".callout")).filter((callout) => !this.controls.has(callout));
      const reading = view instanceof import_obsidian2.MarkdownView ? view.previewMode.containerEl : null;
      if (view instanceof import_obsidian2.MarkdownView && (view.data.includes("[!") || missing.some((callout) => reading?.contains(callout)))) {
        view.previewMode.rerender(true);
      }
      for (const callout of missing) {
        if (reading?.contains(callout)) continue;
        const control = new CalloutCopyControl(callout, this);
        control.load();
        this.adopted.add(control);
      }
    });
  }
  applySettings() {
    for (const control of [...this.controls.values()]) control.applySettings();
  }
  unload() {
    for (const control of [...this.controls.values()]) control.unload();
    this.controls.clear();
    this.adopted.clear();
  }
};

// main.ts
var DEFAULTS = {
  preset: "modern-purple",
  palette: "modern-purple",
  background: "",
  color: "",
  fontSize: "",
  border: false,
  borderColor: "",
  radius: 10,
  padding: 12,
  outerMargin: 4,
  indentWidth: 24,
  defaultIndent: 1,
  iconOnHover: false,
  clickToCopy: false,
  separator: "||",
  markdown: true,
  collapseLines: 20,
  gradient: true,
  gradientStart: "",
  gradientEnd: "",
  gradientAngle: 135,
  accent: true,
  accentGradient: true,
  accentColor: "",
  accentEndColor: "",
  accentWidth: 3,
  shadow: "weak",
  ...CALLOUT_DEFAULTS
};
var CLEARED_COLORS = {
  background: "",
  color: "",
  borderColor: "",
  gradientStart: "",
  gradientEnd: "",
  accentColor: "",
  accentEndColor: ""
};
var PRESETS = {
  "classic": {
    name: "Classic\uFF08\u5F93\u6765\u306E\u30C7\u30B6\u30A4\u30F3\uFF09",
    settings: { gradient: false, accent: false, shadow: "none", border: false, radius: 8 }
  },
  "modern-blue": {
    name: "Modern Blue\uFF08\u8584\u3044\u30D6\u30EB\u30FC\u306E\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\uFF09",
    settings: {
      gradient: true,
      gradientAngle: 135,
      accent: true,
      accentGradient: false,
      accentWidth: 3,
      shadow: "weak",
      border: false,
      radius: 10
    }
  },
  "modern-purple": {
    name: "Modern Purple\uFF08\u8584\u3044\u9752\u7D2B\u306E\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\uFF09",
    settings: {
      gradient: true,
      gradientAngle: 135,
      accent: true,
      accentGradient: true,
      accentWidth: 3,
      shadow: "weak",
      border: false,
      radius: 10
    }
  },
  "light-brown": {
    name: "Light Brown\uFF08\u660E\u308B\u3044\u30D6\u30E9\u30A6\u30F3\u306E\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\uFF09",
    settings: {
      gradient: true,
      gradientAngle: 135,
      accent: true,
      accentGradient: true,
      accentWidth: 3,
      shadow: "weak",
      border: false,
      radius: 10
    }
  },
  "ivory": {
    name: "Ivory\uFF08\u3084\u308F\u3089\u304B\u3044\u30A2\u30A4\u30DC\u30EA\u30FC\uFF09",
    settings: {
      gradient: true,
      gradientAngle: 135,
      accent: true,
      accentGradient: true,
      accentWidth: 3,
      shadow: "weak",
      border: true,
      radius: 10
    }
  },
  "minimal": {
    name: "Minimal\uFF08\u5358\u8272\u30FB\u7D30\u3044\u67A0\u7DDA\u30FB\u5F71\u306A\u3057\uFF09",
    settings: { gradient: false, accent: false, shadow: "none", border: true, radius: 6 }
  }
};
var DESIGN_KEYS = /* @__PURE__ */ new Set([
  ...Object.keys(CLEARED_COLORS),
  "border",
  "radius",
  "gradient",
  "gradientAngle",
  "accent",
  "accentGradient",
  "accentWidth",
  "shadow"
]);
var RENAMED_PRESETS = /* @__PURE__ */ new Map([["dark-brown", "light-brown"]]);
function migrateSettings(saved) {
  if (!saved || typeof saved !== "object") return { ...DEFAULTS };
  if ("preset" in saved) {
    const settings = { ...DEFAULTS, ...saved };
    settings.preset = RENAMED_PRESETS.get(settings.preset) ?? settings.preset;
    settings.palette = RENAMED_PRESETS.get(settings.palette) ?? settings.palette;
    return settings;
  }
  const customized = Boolean(saved.background || saved.color || saved.borderColor || saved.border || saved.radius !== void 0 && saved.radius !== 8);
  return {
    ...DEFAULTS,
    radius: 8,
    ...saved,
    preset: customized ? "custom" : "classic",
    palette: "classic",
    gradient: false,
    accent: false,
    shadow: "none"
  };
}
var LIST_START = /^([ \t]*)(?:[-+*]|\d{1,9}[.)])(?:[ \t]+|$)/;
var FENCE_START = /^((?:[ \t]*(?:>[ \t]?|(?:[-+*]|\d{1,9}[.)])[ \t]+))*[ \t]*)(`{3,}|~{3,})[ \t]*copybox(?=[ \t]|$)(.*)$/;
var LOOSE_CLOSING = /^([ \t\u00a0\u3000>]*)(`{3,}|~{3,})[ \t\u00a0\u3000]*$/;
var INDENT_ATTRIBUTE = /([ \t]+)indent=(\d+)(?=[ \t]|$)/;
var EXCLUDE_FLAG = /(?:^|[ \t])exclude(?=[ \t]|$)/i;
var CODEBLOCK_CUSTOMIZER = "codeblock-customizer";
var CALLOUT_COPY_BUTTONS = "callout-copy-buttons";
var MAX_INDENT = 99;
var OPENING_TIME = 2e3;
var OMITTED_INDENT = 1;
var COLOR_VARIABLES = {
  background: ["--copy-box-background", "--copy-box-effective-background"],
  color: ["--copy-box-color", "--copy-box-effective-color"],
  borderColor: ["--copy-box-border-color", "--copy-box-effective-border"],
  gradientStart: ["--copy-box-gradient-start", "--copy-box-effective-start"],
  gradientEnd: ["--copy-box-gradient-end", "--copy-box-effective-end"],
  accentColor: ["--copy-box-accent-color", "--copy-box-effective-accent"],
  accentEndColor: ["--copy-box-accent-end-color", "--copy-box-effective-accent-end"]
};
function applyBoxStyle(element, settings) {
  const { style, classList } = element;
  for (const key of Object.keys(COLOR_VARIABLES)) {
    style.setProperty(COLOR_VARIABLES[key][0], settings[key]);
  }
  style.setProperty("--copy-box-font-size", settings.fontSize ? settings.fontSize + "px" : "");
  style.setProperty("--copy-box-radius", settings.radius + "px");
  style.setProperty("--copy-box-padding", settings.padding + "px");
  style.setProperty("--copy-box-outer-margin", settings.outerMargin + "px");
  style.setProperty("--copy-box-indent-width", settings.indentWidth + "px");
  style.setProperty("--copy-box-gradient-angle", settings.gradientAngle + "deg");
  style.setProperty("--copy-box-accent-width", settings.accentWidth + "px");
  for (const palette of Object.keys(PRESETS)) {
    classList.toggle("copy-box-palette-" + palette, palette === settings.palette);
  }
  for (const shadow of ["weak", "medium", "strong"]) {
    classList.toggle("copy-box-shadow-" + shadow, shadow === settings.shadow);
  }
  classList.toggle("copy-box-gradient", settings.gradient);
  classList.toggle("copy-box-accent", settings.accent);
  classList.toggle("copy-box-accent-gradient", settings.accentGradient);
  classList.toggle("copy-box-bordered", settings.border);
  classList.toggle("copy-box-hover-icon", settings.iconOnHover);
  classList.toggle("copy-box-clickable", settings.clickToCopy);
}
var parsedMarkdown;
function encodeLineEndings(text) {
  const endings = text.match(LINE_ENDING) ?? [];
  let info = "";
  if (endings.some((ending) => ending !== "\n")) {
    if (endings.every((ending) => ending === "\r\n")) {
      info = " eol=crlf";
    } else if (endings.every((ending) => ending === "\r")) {
      info = " eol=cr";
    } else {
      const codes = endings.map((ending) => ending === "\n" ? "0" : ending === "\r\n" ? "1" : "2");
      info = " eol=" + codes.join("");
    }
  }
  return { lines: text.split(LINE_ENDING), info };
}
function restoreLineEndings(text, info) {
  const eol = fenceAttributes(info).trim().match(/(?:^|\s)eol=(crlf|cr|[012]+)(?=\s|$)/)?.[1];
  if (eol === "crlf") return text.replace(/\n/g, "\r\n");
  if (eol === "cr") return text.replace(/\n/g, "\r");
  if (!eol || eol.length !== (text.match(/\n/g)?.length ?? 0)) return text;
  let index = 0;
  const endings = ["\n", "\r\n", "\r"];
  return text.replace(/\n/g, () => endings[Number(eol[index++])]);
}
function separatorPattern(separator) {
  if (!separator) return null;
  return new RegExp("[ \\t]*" + separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[ \\t]*");
}
function splitParts(line, pattern) {
  return pattern ? line.split(pattern) : [line];
}
function joinParts(text, separator) {
  const pattern = separatorPattern(separator);
  if (!pattern || !text.includes(separator)) return text;
  return text.split("\n").map((line) => splitParts(line, pattern).join("")).join("\n");
}
var MARKDOWN_HINT = /\*\*|`|^[ \t]*(?:[-+*][ \t]|#{1,6}[ \t])/m;
var MARKDOWN_INLINE = /`([^`\n]+)`|\*\*(?![\s*])(.+?)(?<![\s*])\*\*/g;
function renderMarkdownInline(parent, text) {
  let last = 0;
  for (const match of text.matchAll(MARKDOWN_INLINE)) {
    if (match.index > last) parent.appendText(text.slice(last, match.index));
    if (match[1] !== void 0) parent.createEl("code", { cls: "copy-box-md-code", text: match[1] });
    else renderMarkdownInline(parent.createEl("strong"), match[2]);
    last = match.index + match[0].length;
  }
  if (last < text.length) parent.appendText(text.slice(last));
}
function renderMarkdownLine(parent, line) {
  const heading2 = /^#{1,6}[ \t]+(.*)$/.exec(line);
  if (heading2) {
    renderMarkdownInline(parent.createDiv({ cls: "copy-box-line copy-box-md-heading" }), heading2[1]);
    return;
  }
  const item = /^([ \t]*)[-+*][ \t]+(.*)$/.exec(line);
  if (item) {
    const row = parent.createDiv({ cls: "copy-box-line copy-box-md-item" });
    const indent = item[1].replace(/\t/g, "    ").length;
    row.style.setProperty("--copy-box-md-indent", indent + "ch");
    row.createSpan({ cls: "copy-box-md-bullet", text: "\u2022", attr: { "aria-hidden": "true" } });
    renderMarkdownInline(row, item[2]);
    return;
  }
  renderMarkdownInline(parent.createDiv({ cls: "copy-box-line" }), line);
}
function indentLevel(info) {
  return Math.min(MAX_INDENT, Number(INDENT_ATTRIBUTE.exec(fenceAttributes(info))?.[2] ?? OMITTED_INDENT));
}
var TITLE_ATTRIBUTE = /(^|[ \t]+)title="((?:[^"\\]|\\.)*)"/;
var TITLE_DISPLAY = /(?:^|[ \t]+)(show|hide)-title(?=[ \t]|$)/g;
function fenceAttributes(info) {
  return info.replace(TITLE_ATTRIBUTE, "$1");
}
function boxTitle(info) {
  return TITLE_ATTRIBUTE.exec(info)?.[2].replace(/\\(.)/g, "$1").trim() ?? "";
}
function editFenceAttributes(info, edit) {
  const title = TITLE_ATTRIBUTE.exec(info);
  const edited = edit(title ? info.replace(TITLE_ATTRIBUTE, "") : info);
  return title ? edited.replace(/[ \t]*$/, (trailing) => " " + title[0].trimStart() + trailing) : edited;
}
function titleOptions(title) {
  const text = title.replace(/[\r\n]+/g, " ").replace(/`/g, "'").trim();
  return text ? ' title="' + text.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"' : "";
}
function setFenceTitle(info, title) {
  const attributes = editFenceAttributes(info, (rest) => rest.replace(TITLE_DISPLAY, "")).replace(TITLE_ATTRIBUTE, "");
  return attributes.replace(/[ \t]*$/, (trailing) => titleOptions(title) + trailing);
}
var PRESET_ATTRIBUTE = /([ \t]+)preset=(\S*)(?=[ \t]|$)/;
function isPalette(value) {
  return Object.prototype.hasOwnProperty.call(PRESETS, value);
}
function boxPreset(info) {
  const value = PRESET_ATTRIBUTE.exec(fenceAttributes(info))?.[2] ?? "";
  return isPalette(value) ? value : RENAMED_PRESETS.get(value) ?? "";
}
function presetOption(preset) {
  return isPalette(preset) ? " preset=" + preset : "";
}
function setFencePreset(info, preset) {
  return editFenceAttributes(info, (attributes) => {
    const rest = attributes.replace(new RegExp(PRESET_ATTRIBUTE.source, "g"), "");
    return preset ? appendFenceOption(rest, "preset=" + preset) : rest;
  });
}
function boxSettings(settings, info) {
  const preset = boxPreset(info);
  return preset ? { ...settings, ...PRESETS[preset].settings, ...CLEARED_COLORS, palette: preset } : settings;
}
function fenceOptions(markdown) {
  if (!markdown.includes("indent=") && !markdown.includes("eol=") && !markdown.includes("title") && !markdown.includes("preset=")) return "";
  return markdown.split(LINE_ENDING).flatMap((line) => {
    const opening = FENCE_START.exec(line);
    return opening ? [opening[3]] : [];
  }).join("\n");
}
function fencedNodeAt(markdown, offset, side = 1) {
  if (parsedMarkdown?.text !== markdown) {
    const bodyStart2 = /^---[ \t]*\n(?:[^\n]*\n)*?---[ \t]*(?:\n|$)/.exec(markdown)?.[0].length ?? 0;
    parsedMarkdown = { text: markdown, bodyStart: bodyStart2, tree: parser.parse(markdown.slice(bodyStart2)) };
  }
  const { tree, bodyStart } = parsedMarkdown;
  if (offset < bodyStart) return null;
  let node = tree.resolveInner(offset - bodyStart, side);
  while (node.name !== "FencedCode" && node.parent) node = node.parent;
  return node.name === "FencedCode" ? { node, bodyStart } : null;
}
function copyBoxFenceAt(editor, position) {
  const fence = fencedNodeAt(editor.getValue(), editor.posToOffset(position));
  if (!fence) return null;
  const { node, bodyStart } = fence;
  const marks = node.getChildren("CodeMark");
  if (marks.length !== 2) return null;
  const opening = editor.offsetToPos(marks[0].from + bodyStart);
  const closing = editor.offsetToPos(marks[1].to + bodyStart);
  const line = FENCE_START.exec(editor.getLine(opening.line));
  if (!line || line[1].length !== opening.ch) return null;
  return { opening, closing, info: line[3] };
}
function findCopyBoxFence(editor, wholeSelection) {
  const selected = editor.somethingSelected();
  if (wholeSelection && !selected || editor.listSelections().length !== 1) return null;
  const from = editor.getCursor("from");
  const openingLine = FENCE_START.exec(editor.getLine(from.line));
  if (selected && (!openingLine || from.ch > openingLine[1].length)) return null;
  const probe = openingLine ? { line: from.line, ch: openingLine[1].length + 1 } : from;
  const box = copyBoxFenceAt(editor, probe);
  if (!box) return null;
  if (selected) {
    const to = editor.getCursor("to");
    const { opening, closing } = box;
    const includesEnd = to.line === closing.line && to.ch >= closing.ch || to.line === closing.line + 1 && to.ch === 0;
    if (from.line !== opening.line || !includesEnd) return null;
  }
  return box;
}
function positionPastBox(editor) {
  if (editor.somethingSelected()) return null;
  const cursor = editor.getCursor();
  let box = findCopyBoxFence(editor, false);
  if (!box && cursor.ch > 0) box = copyBoxFenceAt(editor, { line: cursor.line, ch: cursor.ch - 1 });
  if (!box) return null;
  while (box) {
    const line = box.closing.line + 1;
    if (line >= editor.lineCount()) return null;
    const opening = FENCE_START.exec(editor.getLine(line));
    box = opening && copyBoxFenceAt(editor, { line, ch: opening[1].length + 1 });
    if (!box) return { line, ch: 0 };
  }
  return null;
}
function closingFenceRepairs(editor, lines) {
  const markdown = editor.getValue();
  const changes = [];
  const repaired = /* @__PURE__ */ new Set();
  for (const line of lines) {
    if (line < 0 || line >= editor.lineCount()) continue;
    const text = editor.getLine(line);
    const loose = LOOSE_CLOSING.exec(text);
    if (!loose) continue;
    const fence = fencedNodeAt(markdown, editor.posToOffset({ line, ch: loose[1].length })) ?? (line > 0 ? fencedNodeAt(markdown, editor.posToOffset({ line: line - 1, ch: editor.getLine(line - 1).length }), -1) : null);
    if (!fence || repaired.has(fence.node.from)) continue;
    const marks = fence.node.getChildren("CodeMark");
    const openingLine = editor.offsetToPos(marks[0].from + fence.bodyStart).line;
    if (openingLine >= line) continue;
    if (marks.length === 2 && editor.offsetToPos(marks[1].from + fence.bodyStart).line <= line) continue;
    const opening = FENCE_START.exec(editor.getLine(openingLine));
    if (!opening || loose[2][0] !== opening[2][0] || loose[2].length < opening[2].length) continue;
    const prefix = opening[1].replace(/(?:[-+*]|\d{1,9}[.)])(?=[ \t])/g, (marker) => " ".repeat(marker.length));
    if (loose[1].split(">").length !== prefix.split(">").length) continue;
    const closing = prefix + opening[2];
    repaired.add(fence.node.from);
    if (closing === text) continue;
    changes.push({ from: { line, ch: 0 }, to: { line, ch: text.length }, text: closing });
  }
  return changes;
}
function repairClosingFences(editor, lines) {
  const changes = closingFenceRepairs(editor, lines);
  if (changes.length) editor.transaction({ changes });
}
function appendFenceOption(info, option) {
  return info.replace(/[ \t]*$/, (trailing) => " " + option + trailing);
}
function excludeFromCodeblockCustomizer(editor) {
  const changes = [];
  for (let line = 0; line < editor.lineCount(); line++) {
    const text = editor.getLine(line);
    const opening = FENCE_START.exec(text);
    if (!opening || EXCLUDE_FLAG.test(fenceAttributes(opening[3]))) continue;
    const box = copyBoxFenceAt(editor, { line, ch: opening[1].length + 1 });
    if (!box || box.opening.line !== line) continue;
    const from = text.length - opening[3].length;
    changes.push({ from: { line, ch: from }, to: { line, ch: text.length }, text: appendFenceOption(opening[3], "exclude") });
  }
  if (changes.length) editor.transaction({ changes });
}
function changeIndent(editor, box, step) {
  const level = indentLevel(box.info);
  const next = Math.max(0, Math.min(MAX_INDENT, level + step));
  if (next === level) return;
  const info = editFenceAttributes(box.info, (attributes) => INDENT_ATTRIBUTE.test(attributes) ? attributes.replace(INDENT_ATTRIBUTE, "$1indent=" + next) : appendFenceOption(attributes, "indent=" + next));
  const line = box.opening.line;
  const end = editor.getLine(line).length;
  const selection = editor.somethingSelected() ? { from: editor.getCursor("anchor"), to: editor.getCursor("head") } : void 0;
  editor.transaction({
    changes: [{ from: { line, ch: end - box.info.length }, to: { line, ch: end }, text: info }],
    selection
  });
}
function isCommentedFence(view, editor, box) {
  const offset = editor.posToOffset(box.opening) + 1;
  return (0, import_language.ensureSyntaxTree)(view.state, offset, 25)?.resolveInner(offset, 1).name.split("_").includes("comment") ?? false;
}
function indentSelectedBox(view, step) {
  if (view.state.selection.ranges.length !== 1 || view.state.selection.main.empty) return false;
  const editor = view.state.field(import_obsidian3.editorInfoField, false)?.editor;
  if (!editor) return false;
  const box = findCopyBoxFence(editor, true);
  if (!box || isCommentedFence(view, editor, box)) return false;
  changeIndent(editor, box, step);
  return true;
}
function indentListItemAfterBox(view, unit) {
  if (view.state.selection.ranges.length !== 1) return false;
  const editor = view.state.field(import_obsidian3.editorInfoField, false)?.editor;
  if (!editor) return false;
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  if (from.line !== to.line) return false;
  const item = LIST_START.exec(editor.getLine(from.line));
  if (!item) return false;
  let previous = from.line - 1;
  while (previous >= 0 && !editor.getLine(previous).trim()) previous--;
  if (previous < 0) return false;
  const closingText = editor.getLine(previous);
  const box = copyBoxFenceAt(editor, { line: previous, ch: closingText.length - closingText.trimStart().length });
  if (!box || box.closing.line !== previous || isCommentedFence(view, editor, box)) return false;
  const changes = [];
  let parentItem;
  const fence = fencedNodeAt(editor.getValue(), editor.posToOffset(box.opening) + 1);
  const listItem = fence?.node.parent;
  if (fence && listItem?.name === "ListItem") {
    parentItem = LIST_START.exec(editor.getLine(editor.offsetToPos(listItem.from + fence.bodyStart).line));
  } else {
    const above = box.opening.ch === 0 ? adjacentListItem(editor, box.opening.line) : null;
    if (!above) return false;
    parentItem = above;
    const prefix = " ".repeat(columns(above[0]));
    for (let line = box.opening.line; line <= box.closing.line; line++) {
      changes.push({ from: { line, ch: 0 }, text: prefix });
    }
  }
  if (!parentItem) return false;
  const width = columns(item[1]);
  const next = item[1] + unit;
  if (columns(next) > columns(parentItem[1] + unit)) {
    if (changes.length) editor.transaction({ changes });
    return true;
  }
  for (let line = from.line; line < editor.lineCount(); line++) {
    const text = editor.getLine(line);
    if (line > from.line && text.trim() && columns(text.match(/^[ \t]*/)?.[0] ?? "") <= width) break;
    if (text.trim()) changes.push({ from: { line, ch: 0 }, text: unit });
  }
  editor.transaction({ changes });
  return true;
}
function trimCopyBoxPaste(event, view) {
  const clipboard = event.clipboardData;
  if (event.defaultPrevented || !clipboard || clipboard.files.length || view.state.readOnly || view.state.selection.ranges.length !== 1) {
    return false;
  }
  const pasted = clipboard.getData("text/plain");
  const text = pasted.trim();
  if (text === pasted && !/[\r\n]/.test(pasted)) return false;
  const editor = view.state.field(import_obsidian3.editorInfoField, false)?.editor;
  if (!editor) return false;
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const box = copyBoxFenceAt(editor, from);
  if (!box || from.line <= box.opening.line || to.line >= box.closing.line || isCommentedFence(view, editor, box)) {
    return false;
  }
  const prefix = editor.getLine(box.opening.line).slice(0, box.opening.ch).replace(/(?:[-+*]|\d{1,9}[.)])(?=[ \t])/g, (marker) => " ".repeat(marker.length));
  if (text === pasted && !prefix) return false;
  const firstLine = editor.getLine(from.line);
  const contentStart = firstLine.startsWith(prefix) ? prefix.length : 0;
  if (from.line === to.line && to.ch < contentStart) return false;
  if (!text) return true;
  const start = { line: from.line, ch: Math.max(from.ch, contentStart) };
  const before = firstLine.slice(0, start.ch);
  const missingPrefix = !firstLine.trim() && prefix.startsWith(before) ? prefix.slice(before.length) : "";
  const insert = missingPrefix + text.replace(LINE_ENDING, "\n" + prefix);
  const offset = editor.posToOffset(start);
  view.dispatch({
    changes: { from: offset, to: editor.posToOffset(to), insert },
    selection: { anchor: offset + insert.length },
    userEvent: "input.paste",
    scrollIntoView: true
  });
  return true;
}
function adjacentListItem(editor, line) {
  for (let index = line - 1; index >= 0; index--) {
    const previous = editor.getLine(index);
    const item = LIST_START.exec(previous);
    if (item) return item;
    if (!/^[ \t]+\S/.test(previous)) break;
  }
  return null;
}
function listContinuationIndent(editor, line, indent) {
  const width = columns(indent);
  if (width === 0) {
    const item = adjacentListItem(editor, line);
    return item ? " ".repeat(columns(item[0])) : "";
  }
  for (let index = line - 1; index >= 0; index--) {
    const previous = editor.getLine(index);
    if (!previous.trim()) continue;
    const item = LIST_START.exec(previous);
    if (item && columns(item[1]) < width && columns(item[0]) <= width) {
      const contentWidth = columns(item[0]);
      return width < contentWidth + 4 ? indent : " ".repeat(contentWidth);
    }
    if (columns(previous.match(/^[ \t]*/)?.[0] ?? "") < width) break;
  }
  return width < 4 ? indent : "";
}
function insertCopyBox(editor, text, level, exclude) {
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const original = editor.getLine(from.line);
  const before = original.slice(0, from.ch);
  const after = editor.getLine(to.line).slice(to.ch);
  const list = LIST_START.exec(before);
  const addListSpace = list && !/[ \t]$/.test(list[0]) ? " " : "";
  const selected = editor.somethingSelected();
  const leading = before.match(/^[ \t]*/)?.[0] ?? "";
  const indent = list ? " ".repeat(columns(list[0] + addListSpace)) : listContinuationIndent(editor, from.line, leading);
  let replaceFrom = from;
  let replaceTo = to;
  let openingPrefix = "\n" + indent;
  let closingSuffix = after ? "\n" + indent : "";
  if (before === leading) {
    replaceFrom = { line: from.line, ch: 0 };
    openingPrefix = indent;
    if (from.line === to.line && !original.trim() && !selected) {
      replaceTo = { line: to.line, ch: original.length };
      closingSuffix = "";
    } else if (after.startsWith(" ") || after.startsWith("	")) {
      closingSuffix = "\n";
    }
  } else if (list && before === list[0] && (selected || !after.trim())) {
    openingPrefix = addListSpace;
  }
  if (!closingSuffix && to.line === editor.lineCount() - 1) {
    closingSuffix = "\n";
  }
  let fenceWidth = 3;
  for (const match of text.matchAll(/`+/g)) fenceWidth = Math.max(fenceWidth, match[0].length + 1);
  const fence = "`".repeat(fenceWidth);
  const { lines, info } = encodeLineEndings(text);
  const body = lines.map((line) => indent + line).join("\n");
  const options = " indent=" + level + info + (exclude ? " exclude" : "");
  const replacement = openingPrefix + fence + "copybox" + options + "\n" + body + "\n" + indent + fence + closingSuffix;
  editor.replaceRange(replacement, replaceFrom, replaceTo);
  const firstContentLine = from.line + (openingPrefix.startsWith("\n") ? 2 : 1);
  editor.setCursor({ line: firstContentLine, ch: indent.length });
  editor.focus();
}
function splitSource(data) {
  return { lines: data.split(/\r\n|\r|\n/), eol: data.includes("\r\n") ? "\r\n" : "\n" };
}
function continuationPrefix(openingPrefix) {
  return openingPrefix.replace(/(?:[-+*]|\d{1,9}[.)])(?=[ \t])/g, (marker) => " ".repeat(marker.length));
}
function stripContainer(line, prefix) {
  if (line.startsWith(prefix)) return line.slice(prefix.length);
  const quotes = prefix.split(">").length - 1;
  if (!quotes) return stripIndent(line, columns(prefix));
  return line.replace(new RegExp("^(?:[ \\t]*>[ \\t]?){0," + quotes + "}"), "");
}
function sourceBoxes(lines) {
  const text = lines.join("\n");
  const bodyStart = /^---[ \t]*\n(?:[^\n]*\n)*?---[ \t]*(?:\n|$)/.exec(text)?.[0].length ?? 0;
  const lineStarts = [0];
  for (const line of lines) lineStarts.push(lineStarts[lineStarts.length - 1] + line.length + 1);
  const lineAt = (offset) => {
    let low = 0;
    let high = lines.length - 1;
    while (low < high) {
      const middle = low + high + 1 >> 1;
      if (lineStarts[middle] <= offset) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  const boxes = [];
  parser.parse(text.slice(bodyStart)).iterate({
    enter: (node) => {
      if (node.name !== "FencedCode") return;
      const marks = node.node.getChildren("CodeMark");
      if (marks.length !== 2) return false;
      const opening = lineAt(marks[0].from + bodyStart);
      const match = FENCE_START.exec(lines[opening]);
      if (!match || lineStarts[opening] + match[1].length !== marks[0].from + bodyStart) return false;
      boxes.push({ opening, closing: lineAt(marks[1].from + bodyStart), match });
      return false;
    }
  });
  return boxes;
}
function boxText(lines, box) {
  const prefix = continuationPrefix(box.match[1]);
  return lines.slice(box.opening + 1, box.closing).map((line) => stripContainer(line, prefix)).join("\n");
}
function fenceFromLine(lines, line) {
  const match = FENCE_START.exec(lines[line] ?? "");
  if (!match) return null;
  for (let index = line + 1; index < lines.length; index++) {
    const closing = /^[ \t>]*(`{3,}|~{3,})[ \t]*$/.exec(lines[index]);
    if (closing && closing[1][0] === match[2][0] && closing[1].length >= match[2].length) {
      return { opening: line, closing: index, match };
    }
  }
  return null;
}
function looseText(text) {
  return text.split("\n").map((line) => line.trim()).join("\n").replace(/^\n+|\n+$/g, "");
}
function findSourceBox(lines, expectedLine, text, boxes = sourceBoxes(lines)) {
  const expected = boxes.find((box) => box.opening === expectedLine) ?? fenceFromLine(lines, expectedLine);
  for (const same of [
    (box) => boxText(lines, box) === text,
    (box) => looseText(boxText(lines, box)) === looseText(text)
  ]) {
    if (expected && same(expected)) return expected;
    const found = boxes.filter(same);
    if (found.length === 1) return found[0];
    if (found.length > 1) return null;
  }
  return null;
}
function fenceFor(text, char, minimum) {
  let width = Math.max(3, minimum);
  for (const run of text.match(char === "`" ? /`+/g : /~+/g) ?? []) width = Math.max(width, run.length + 1);
  return char.repeat(width);
}
function replaceBoxText(lines, box, text, info = box.match[3]) {
  const [, openingPrefix, oldFence] = box.match;
  const prefix = continuationPrefix(openingPrefix);
  const fence = fenceFor(text, oldFence[0], oldFence.length);
  const options = editFenceAttributes(info, (attributes) => attributes.replace(/[ \t]+eol=\S*/g, ""));
  const closing = lines[box.closing].replace(/(`{3,}|~{3,})/, fence);
  const body = text.split("\n").map((line) => prefix + line);
  lines.splice(
    box.opening,
    box.closing - box.opening + 1,
    openingPrefix + fence + "copybox" + options,
    ...body,
    closing
  );
}
function deleteBox(lines, box) {
  let count = box.closing - box.opening + 1;
  const before = lines[box.opening - 1];
  const after = lines[box.closing + 1];
  if ((before === void 0 || !before.trim()) && after !== void 0 && !after.trim()) count++;
  const item = LIST_START.exec(lines[box.opening]);
  if (item && box.match[1].length >= item[0].length) {
    lines.splice(box.opening, count, box.match[1].replace(/[ \t]+$/, ""));
  } else {
    lines.splice(box.opening, count);
  }
}
function boxLines(draft, indent, level, exclude) {
  const { text } = draft;
  const fence = fenceFor(text, "`", 3);
  const options = " indent=" + level + (exclude ? " exclude" : "") + presetOption(draft.preset) + titleOptions(draft.title);
  return [indent + fence + "copybox" + options, ...text.split("\n").map((line) => indent + line), indent + fence];
}
function insertBoxAfter(lines, line, text, level, exclude) {
  if (line < 0 || line >= lines.length) return false;
  const item = LIST_START.exec(lines[line]);
  if (item) {
    let end = line;
    while (end + 1 < lines.length && lines[end + 1].trim() && !LIST_START.test(lines[end + 1]) && !/^[ \t>]*(`{3,}|~{3,})/.test(lines[end + 1])) end++;
    const indent = item[1] + " ".repeat(columns(item[0]) - columns(item[1]));
    lines.splice(end + 1, 0, ...boxLines(text, indent, level, exclude));
    return true;
  }
  if (/^[ \t]*>/.test(lines[line])) return false;
  const box = boxLines(text, "", level, exclude);
  const needsBlank = lines[line].trim() !== "";
  lines.splice(line + 1, 0, ...needsBlank ? ["", ...box] : box);
  return true;
}
function replaceChangedText(editor, before, after) {
  if (before === after) return;
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let end = 0;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
  editor.replaceRange(
    after.slice(start, after.length - end),
    editor.offsetToPos(start),
    editor.offsetToPos(before.length - end)
  );
}
var CopyBoxTextModal = class extends import_obsidian3.Modal {
  constructor(app, heading2, initial, onSubmit, settings) {
    super(app);
    this.heading = heading2;
    this.onSubmit = onSubmit;
    this.settings = settings;
    this.draft = { ...initial };
  }
  onOpen() {
    this.setTitle(this.heading);
    new import_obsidian3.Setting(this.contentEl).setName("\u30BF\u30A4\u30C8\u30EB").setDesc("\u5165\u529B\u3059\u308B\u3068\u672C\u6587\u306E\u4E0A\u306B\u8868\u793A\u3057\u307E\u3059\u3002\u7A7A\u6B04\u306A\u3089\u30BF\u30A4\u30C8\u30EB\u3092\u8868\u793A\u3057\u307E\u305B\u3093\u3002").addText((input) => {
      input.setPlaceholder("\u306A\u3057").setValue(this.draft.title).onChange((value) => {
        this.draft.title = value;
      });
      input.inputEl.addClass("copy-box-title-input");
    });
    this.addPresetPicker();
    const label = this.contentEl.createDiv({ cls: "copy-box-editor-label" });
    label.createSpan({ text: "\u672C\u6587" });
    this.textarea = this.contentEl.createEl("textarea", { cls: "copy-box-editor" });
    const separator = this.settings.separator;
    if (separator) {
      const insert = label.createEl("button", {
        cls: "copy-box-insert-separator",
        text: "\u533A\u5207\u308A\u8A18\u53F7 " + separator + " \u3092\u633F\u5165",
        attr: { type: "button" }
      });
      (0, import_obsidian3.setTooltip)(insert, "\u30AB\u30FC\u30BD\u30EB\u4F4D\u7F6E\u306B\u533A\u5207\u308A\u8A18\u53F7\u3092\u5165\u308C\u307E\u3059\u3002\u533A\u5207\u3063\u305F\u90E8\u5206\u3054\u3068\u306B\u30AF\u30EA\u30C3\u30AF\u3067\u30B3\u30D4\u30FC\u3067\u304D\u307E\u3059\u3002");
      insert.addEventListener("mousedown", (event) => event.preventDefault());
      insert.addEventListener("click", () => this.insertSeparator());
    }
    this.textarea.value = this.draft.text;
    this.textarea.rows = Math.min(12, Math.max(3, this.draft.text.split("\n").length + 1));
    this.textarea.spellcheck = false;
    this.scope.register(["Mod"], "Enter", () => {
      this.submit();
      return false;
    });
    new import_obsidian3.Setting(this.contentEl).setDesc("Ctrl/Cmd + Enter \u3067\u4FDD\u5B58").addButton((button) => button.setButtonText("\u30AD\u30E3\u30F3\u30BB\u30EB").onClick(() => this.close())).addButton((button) => button.setButtonText("\u4FDD\u5B58").setCta().onClick(() => this.submit()));
    window.setTimeout(() => this.textarea.focus());
  }
  // Sample boxes in each design, chosen by click or arrow keys like radio buttons.
  addPresetPicker() {
    new import_obsidian3.Setting(this.contentEl).setName("\u30C7\u30B6\u30A4\u30F3").setDesc("\u3053\u306E\u30DC\u30C3\u30AF\u30B9\u3060\u3051\u306B\u4F7F\u3046\u30D7\u30EA\u30BB\u30C3\u30C8\u3067\u3059\u3002\u300C\u5171\u901A\u8A2D\u5B9A\u300D\u306A\u3089\u8A2D\u5B9A\u753B\u9762\u306E\u30C7\u30B6\u30A4\u30F3\u306B\u5F93\u3044\u307E\u3059\u3002").settingEl.addClass("copy-box-preset-heading");
    const group = this.contentEl.createDiv({
      cls: "copy-box-preset-picker",
      attr: { role: "radiogroup", "aria-label": "\u30C7\u30B6\u30A4\u30F3" }
    });
    const choices = [
      { value: "", label: "\u5171\u901A\u8A2D\u5B9A" },
      ...Object.entries(PRESETS).map(([value, preset]) => ({ value, label: preset.name.replace(/（.*$/, "") }))
    ];
    const options = choices.map((choice) => {
      const option = group.createDiv({ cls: "copy-box-preset-option", attr: { role: "radio" } });
      const sample = option.createDiv({ cls: "copy-box copy-box-preset-sample" });
      applyBoxStyle(sample, boxSettings(this.settings, presetOption(choice.value)));
      sample.createDiv({ text: "Aa \u30B3\u30D4\u30FC" });
      option.createDiv({ cls: "copy-box-preset-label", text: choice.label });
      return option;
    });
    const select = (index, focus = false) => {
      this.draft.preset = choices[index].value;
      options.forEach((option, i) => {
        option.toggleClass("is-selected", i === index);
        option.setAttribute("aria-checked", String(i === index));
        option.tabIndex = i === index ? 0 : -1;
      });
      if (focus) options[index].focus();
    };
    options.forEach((option, index) => {
      option.addEventListener("click", () => select(index));
      option.addEventListener("keydown", (event) => {
        const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
        if (step) {
          event.preventDefault();
          select((index + step + options.length) % options.length, true);
        } else if (event.key === " ") {
          event.preventDefault();
          select(index);
        }
      });
    });
    select(Math.max(0, choices.findIndex((choice) => choice.value === this.draft.preset)));
  }
  insertSeparator() {
    const textarea = this.textarea;
    textarea.focus();
    const separator = this.settings.separator;
    if (!textarea.ownerDocument.execCommand("insertText", false, separator)) {
      textarea.setRangeText(separator, textarea.selectionStart, textarea.selectionEnd, "end");
    }
  }
  submit() {
    this.close();
    this.onSubmit({ ...this.draft, text: this.textarea.value });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var CopyBoxDeleteModal = class extends import_obsidian3.Modal {
  constructor(app, text, onConfirm) {
    super(app);
    this.text = text;
    this.onConfirm = onConfirm;
  }
  onOpen() {
    this.setTitle("Copy Box \u3092\u524A\u9664");
    this.contentEl.createEl("p", { text: "\u3053\u306E\u30DC\u30C3\u30AF\u30B9\u3092\u30CE\u30FC\u30C8\u304B\u3089\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F" });
    if (this.text) this.contentEl.createDiv({ cls: "copy-box-delete-preview", text: this.text });
    new import_obsidian3.Setting(this.contentEl).addButton((button) => button.setButtonText("\u30AD\u30E3\u30F3\u30BB\u30EB").onClick(() => this.close())).addButton((button) => button.setButtonText("\u524A\u9664").setWarning().onClick(() => {
      this.close();
      this.onConfirm();
    }));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var CopyBoxRender = class extends import_obsidian3.MarkdownRenderChild {
  constructor(containerEl, plugin, text, info, sourcePath, relativeLine, sourceLine, live = false) {
    super(containerEl);
    this.plugin = plugin;
    this.text = text;
    this.info = info;
    this.sourcePath = sourcePath;
    this.relativeLine = relativeLine;
    this.sourceLine = sourceLine;
    this.live = live;
    this.expandButtons = [];
    this.expanded = false;
    this.renderedKey = null;
  }
  onload() {
    this.box = this.containerEl.createDiv({ cls: "copy-box" });
    this.box.style.setProperty("--copy-box-indent-level", String(indentLevel(this.info)));
    this.box.createDiv({ cls: "copy-box-control-spacer", attr: { "aria-hidden": "true" } });
    const header = this.box.createDiv({ cls: "copy-box-header" });
    this.title = header.createDiv({ cls: "copy-box-title" });
    const controls = header.createDiv({ cls: "copy-box-controls" });
    const editable = this.live || this.sourceLine !== void 0;
    this.button = new CopyButton(controls, "copy-box-copy-button", "\u30C6\u30AD\u30B9\u30C8\u3092\u30B3\u30D4\u30FC");
    if (editable) {
      const more = createIconButton(controls, "copy-box-menu-button", "more-horizontal", "\u30DC\u30C3\u30AF\u30B9\u306E\u64CD\u4F5C");
      const showMenu = (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.plugin.showBoxMenu(event, this);
      };
      this.registerDomEvent(more, "click", showMenu);
      this.registerDomEvent(this.box, "contextmenu", showMenu);
    }
    this.box.style.setProperty("--copy-box-control-count", String(controls.childElementCount));
    const body = this.box.createDiv({ cls: "copy-box-body" });
    const top = body.createEl("button", { cls: "copy-box-expand copy-box-expand-top", attr: { type: "button" } });
    this.content = body.createDiv({ cls: "copy-box-text" });
    const bottom = body.createEl("button", { cls: "copy-box-expand", attr: { type: "button" } });
    this.expandButtons = [top, bottom];
    for (const button of this.expandButtons) {
      button.hidden = true;
      this.registerDomEvent(button, "click", (event) => {
        event.stopPropagation();
        this.expanded = !this.expanded;
        this.updateCollapse();
        if (!this.expanded) this.box.scrollIntoView({ block: "nearest" });
      });
    }
    const view = this.containerEl.ownerDocument.defaultView;
    if (view) {
      const observer = new view.ResizeObserver(() => this.updateCollapse());
      observer.observe(this.content);
      this.register(() => observer.disconnect());
    }
    this.registerDomEvent(this.button.el, "click", (event) => {
      event.stopPropagation();
      void this.copy();
    });
    this.registerDomEvent(this.box, "click", () => {
      if (!this.plugin.settings.clickToCopy || this.selectingText()) return;
      void this.copy();
    });
    this.plugin.rendered.add(this);
    this.applySettings();
    if (!this.live && this.sourceLine) void this.plugin.syncReadingBox(this);
    this.alignOutsideList();
  }
  // The box position depends only on its indent level, not on the list it is in.
  // Reading view nests it in <li>, so cancel the list indentation there.
  alignOutsideList() {
    const view = this.containerEl.ownerDocument.defaultView;
    if (!view || !this.containerEl.parentElement?.closest("li")) return;
    const align = () => {
      let list = this.containerEl.parentElement?.closest("ul, ol");
      while (list?.parentElement?.closest("ul, ol")) list = list.parentElement.closest("ul, ol");
      const edge = list?.parentElement;
      if (!edge || !this.containerEl.isConnected) return;
      const style = view.getComputedStyle(this.containerEl);
      const margin = parseFloat(style.marginInlineStart) || 0;
      const rtl = style.direction === "rtl";
      const box = this.containerEl.getBoundingClientRect();
      const bounds = edge.getBoundingClientRect();
      const offset = rtl ? bounds.right - (box.right + margin) : box.left - margin - bounds.left;
      this.containerEl.style.marginInlineStart = offset > 0 ? -offset + "px" : "";
    };
    const observer = new view.ResizeObserver(() => align());
    observer.observe(this.containerEl.parentElement);
    this.register(() => observer.disconnect());
  }
  onunload() {
    this.button?.dispose();
    this.plugin.rendered.delete(this);
    this.box?.remove();
  }
  get fenceInfo() {
    return this.info;
  }
  updateFenceOptions(info) {
    if (info === this.info) return;
    this.info = info;
    this.box.style.setProperty("--copy-box-indent-level", String(indentLevel(info)));
    applyBoxStyle(this.box, boxSettings(this.plugin.settings, info));
    this.updateTitle();
  }
  updateTitle() {
    const title = boxTitle(this.info);
    this.title.textContent = title;
    this.title.hidden = !title;
    this.box.classList.toggle("copy-box-titled", !!title);
  }
  applySettings() {
    applyBoxStyle(this.box, boxSettings(this.plugin.settings, this.info));
    this.renderText();
    this.updateTitle();
    this.updateCollapse();
  }
  updateCollapse() {
    const lines = this.plugin.settings.collapseLines;
    const view = this.containerEl.ownerDocument.defaultView;
    if (!this.content || !view) return;
    const style = view.getComputedStyle(this.content);
    const lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) || 16) * 1.5;
    const overflowing = lines > 0 && this.content.scrollHeight > lineHeight * (lines + 2);
    const collapsed = overflowing && !this.expanded;
    this.content.style.setProperty("--copy-box-collapse-lines", String(lines));
    if (this.content.classList.contains("copy-box-collapsed") !== collapsed) {
      this.content.classList.toggle("copy-box-collapsed", collapsed);
    }
    const label = this.expanded ? "\u6298\u308A\u305F\u305F\u3080" : "\u3059\u3079\u3066\u8868\u793A\uFF08" + this.text.split("\n").length + " \u884C\uFF09";
    for (const button of this.expandButtons) {
      button.hidden = !overflowing;
      if (button.textContent !== label) {
        button.textContent = label;
        button.setAttribute("aria-expanded", String(this.expanded));
      }
    }
  }
  // Lines with the separator show each part as a button that copies only that part.
  renderText() {
    const { separator, markdown: markdownSetting } = this.plugin.settings;
    const key = separator + "\n" + markdownSetting;
    if (this.renderedKey === key) return;
    this.renderedKey = key;
    const pattern = this.text.includes(separator) ? separatorPattern(separator) : null;
    const markdown = markdownSetting && MARKDOWN_HINT.test(this.text);
    this.content.empty();
    if (!pattern && !markdown) {
      this.content.textContent = this.text;
      return;
    }
    let plain = [];
    const flushPlain = () => {
      if (markdown) for (const line of plain) renderMarkdownLine(this.content, line);
      else if (plain.length) this.content.createDiv({ cls: "copy-box-plain", text: plain.join("\n") });
      plain = [];
    };
    for (const line of this.text.split("\n")) {
      const parts = pattern ? splitParts(line, pattern).filter((part) => part) : [];
      if (parts.length < 2) {
        plain.push(line);
        continue;
      }
      flushPlain();
      const group = this.content.createDiv({ cls: "copy-box-parts" });
      parts.forEach((part, partIndex) => {
        if (partIndex > 0) group.createDiv({ cls: "copy-box-separator", attr: { "aria-hidden": "true" } });
        const segment = group.createDiv({
          cls: "copy-box-part",
          text: part,
          attr: { role: "button", tabindex: "0", "aria-label": "\u3053\u306E\u90E8\u5206\u3092\u30B3\u30D4\u30FC: " + part }
        });
        (0, import_obsidian3.setTooltip)(segment, "\u3053\u306E\u90E8\u5206\u3092\u30B3\u30D4\u30FC");
        this.registerDomEvent(segment, "click", (event) => {
          event.stopPropagation();
          if (this.selectingText()) return;
          void this.copyPart(segment, part);
        });
        this.registerDomEvent(segment, "keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          void this.copyPart(segment, part);
        });
      });
    }
    flushPlain();
  }
  // A drag that selects text inside the box is not a click to copy.
  selectingText() {
    const selection = this.box.ownerDocument.getSelection();
    return !!selection && !selection.isCollapsed && (!!selection.anchorNode && this.box.contains(selection.anchorNode) || !!selection.focusNode && this.box.contains(selection.focusNode));
  }
  async copyPart(segment, part) {
    if (!await writeClipboard(this.box, part)) return;
    segment.removeClass("copy-box-part-copied");
    void segment.offsetWidth;
    segment.addClass("copy-box-part-copied");
    new import_obsidian3.Notice("\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F: " + part);
  }
  get copyText() {
    return restoreLineEndings(joinParts(this.text, this.plugin.settings.separator), this.info);
  }
  async copy() {
    if (!await writeClipboard(this.box, this.copyText)) return;
    this.button.showCopied();
    new import_obsidian3.Notice("\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F");
  }
};
var CopyBoxPlugin = class extends import_obsidian3.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULTS };
    this.rendered = /* @__PURE__ */ new Set();
    this.callouts = new CalloutCopy(this);
    this.previewOptions = /* @__PURE__ */ new Map();
    this.sections = /* @__PURE__ */ new WeakMap();
    this.saveQueue = Promise.resolve();
    // The note that each view last opened.
    this.openedFiles = /* @__PURE__ */ new WeakMap();
  }
  async onload() {
    this.settings = migrateSettings(await this.loadData());
    this.registerMarkdownPostProcessor((root, context) => {
      this.sections.set(root, context);
      const blocks = root.querySelectorAll("pre > code.language-copybox");
      if (!blocks.length) return;
      const section = context.getSectionInfo(root);
      const lines = section?.text.split(LINE_ENDING);
      if (section && !this.previewOptions.has(context.sourcePath)) {
        this.previewOptions.set(context.sourcePath, fenceOptions(section.text));
      }
      for (const code of blocks) {
        const pre = code.parentElement;
        if (!pre) continue;
        const relativeLine = Number(code.dataset.line ?? 0);
        const line = lines?.[(section?.lineStart ?? 0) + relativeLine];
        const info = FENCE_START.exec(line ?? "")?.[3] ?? "";
        const source = (code.textContent ?? "").replace(/\n$/, "");
        const container = root.ownerDocument.createElement("div");
        container.className = "block-language-copybox";
        pre.replaceWith(container);
        const sourceLine = () => {
          const current = context.getSectionInfo(root);
          return current ? current.lineStart + relativeLine : null;
        };
        this.render(context, container, source, info, relativeLine, section ? sourceLine : void 0);
      }
    }, -100);
    this.registerMarkdownCodeBlockProcessor("copybox", (source, container, context) => {
      const section = context.getSectionInfo(container);
      const lines = section?.text.split(LINE_ENDING);
      const start = section?.lineStart ?? -1;
      const opening = FENCE_START.exec(lines?.[start] ?? "");
      if (opening && lines && section) {
        const raw = lines.slice(start + 1, section.lineEnd).join("\n");
        if (opening[1] && !opening[1].includes(">")) {
          const width = columns(opening[1]);
          if (raw === source) {
            source = source.split("\n").map((line) => stripIndent(line, width)).join("\n");
          }
        }
      }
      this.render(context, container, source, opening?.[3] ?? "", 0, void 0, true);
    });
    this.registerMarkdownPostProcessor((root, context) => this.callouts.process(root, context));
    if (this.app.workspace.layoutReady) this.callouts.attachToOpenViews();
    this.register(() => this.callouts.unload());
    this.addCommand({
      id: "insert",
      name: "\u7A7A\u306E\u30DC\u30C3\u30AF\u30B9\u3092\u633F\u5165",
      editorCallback: (editor) => this.insertBox(editor, "")
    });
    this.addCommand({
      id: "convert-selection",
      name: "\u9078\u629E\u30C6\u30AD\u30B9\u30C8\u3092\u30DC\u30C3\u30AF\u30B9\u306B\u5909\u63DB",
      editorCheckCallback: (checking, editor) => {
        if (!editor.somethingSelected()) return false;
        if (!checking) this.insertBox(editor, editor.getSelection());
        return true;
      }
    });
    this.addCommand({
      id: "insert-clipboard",
      name: "\u30AF\u30EA\u30C3\u30D7\u30DC\u30FC\u30C9\u304B\u3089\u30DC\u30C3\u30AF\u30B9\u3092\u4F5C\u6210",
      editorCallback: (editor) => {
        void this.insertClipboard(editor);
      }
    });
    this.addCommand({
      id: "select-box",
      name: "\u30DC\u30C3\u30AF\u30B9\u5168\u4F53\u3092\u9078\u629E",
      editorCheckCallback: (checking, editor) => {
        const box = findCopyBoxFence(editor, false);
        if (!box) return false;
        if (!checking) editor.setSelection(box.opening, box.closing);
        return true;
      }
    });
    for (const step of [1, -1]) {
      this.addCommand({
        id: step === 1 ? "indent" : "outdent",
        name: step === 1 ? "\u30DC\u30C3\u30AF\u30B9\u30921\u6BB5\u53F3\u306B\u79FB\u52D5" : "\u30DC\u30C3\u30AF\u30B9\u30921\u6BB5\u5DE6\u306B\u79FB\u52D5",
        editorCheckCallback: (checking, editor) => {
          const box = findCopyBoxFence(editor, false);
          if (!box) return false;
          if (!checking) changeIndent(editor, box, step);
          return true;
        }
      });
    }
    this.registerEditorExtension([
      import_state.Prec.highest(import_view2.keymap.of([
        { key: "Tab", run: (view) => indentSelectedBox(view, 1) || indentListItemAfterBox(view, this.indentUnit()) },
        { key: "Shift-Tab", run: (view) => indentSelectedBox(view, -1) }
      ])),
      import_state.Prec.high(import_view2.EditorView.domEventHandlers({ paste: trimCopyBoxPaste })),
      import_view2.EditorView.updateListener.of((update) => {
        if (update.docChanged) this.queueClosingRepair(update);
        if (update.docChanged || update.selectionSet || update.viewportChanged) {
          this.syncLiveOptions(update.view);
        }
      })
    ]);
    this.registerEvent(this.app.workspace.on("editor-change", (editor, info) => {
      if (info instanceof import_obsidian3.MarkdownView && fenceOptions(info.data) !== fenceOptions(editor.getValue())) {
        info.previewMode.rerender(true);
      }
    }));
    this.registerEvent(this.app.metadataCache.on("changed", (file, markdown) => {
      for (const box of this.rendered) {
        if (!box.live && box.sourceLine && box.sourcePath === file.path) this.applyReadingOptions(box, markdown);
      }
      const previous = this.previewOptions.get(file.path);
      if (previous === void 0) return;
      const next = fenceOptions(markdown);
      if (previous === next) return;
      this.previewOptions.set(file.path, next);
      for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
        if (view instanceof import_obsidian3.MarkdownView && view.file === file && view.getMode() === "preview") {
          view.previewMode.rerender(true);
        }
      }
    }));
    this.registerEvent(this.app.workspace.on("file-open", (file) => {
      if (file) this.showBoxesOnOpen(file);
      const view = this.app.workspace.getActiveViewOfType(import_obsidian3.MarkdownView);
      if (!view) return;
      const editor = view.editor;
      const lines = [];
      for (let line = 0; line < editor.lineCount(); line++) {
        if (LOOSE_CLOSING.test(editor.getLine(line))) lines.push(line);
      }
      if (lines.length) repairClosingFences(editor, lines);
      if (this.codeblockCustomizerEnabled()) excludeFromCodeblockCustomizer(editor);
    }));
    this.register(() => this.stopOpening?.());
    this.registerDomEvent(document, "contextmenu", (event) => this.readingViewMenu(event));
    this.addSettingTab(new CopyBoxSettingTab(this));
  }
  // A note can open with the cursor in a box, which shows the code of the box. Obsidian and other
  // plugins can load the text and set the cursor well after the event, so keep looking for a while,
  // but only until the user presses a key or a button outside the sidebars, where notes are opened.
  showBoxesOnOpen(file) {
    this.stopOpening?.();
    const documents = /* @__PURE__ */ new Set([document]);
    this.app.workspace.iterateAllLeaves((leaf) => {
      documents.add(leaf.view.containerEl.ownerDocument);
    });
    const views = /* @__PURE__ */ new Set();
    const checked = /* @__PURE__ */ new WeakMap();
    const end = Date.now() + OPENING_TIME;
    const check = () => {
      for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
        if (!(view instanceof import_obsidian3.MarkdownView) || view.file !== file) continue;
        if (this.openedFiles.get(view) !== file) {
          this.openedFiles.set(view, file);
          views.add(view);
        }
        if (!views.has(view)) continue;
        const element = view.contentEl.querySelector(".cm-editor");
        const editorView = element && import_view2.EditorView.findFromDOM(element);
        if (!editorView || checked.get(editorView) === editorView.state) continue;
        checked.set(editorView, editorView.state);
        if (!editorView.state.field(import_obsidian3.editorLivePreviewField, false)) continue;
        const position = positionPastBox(view.editor);
        if (position) editorView.dispatch({ selection: { anchor: view.editor.posToOffset(position) } });
      }
      if (Date.now() >= end) this.stopOpening?.();
    };
    const timer = window.setInterval(check, 50);
    const stopOnInput = (event) => {
      const target = event.target;
      if (!target?.closest?.(".mod-left-split, .mod-right-split")) stop();
    };
    const stop = () => {
      window.clearInterval(timer);
      for (const item of documents) {
        for (const type of ["keydown", "pointerdown"]) item.removeEventListener(type, stopOnInput, true);
      }
      this.stopOpening = void 0;
    };
    for (const item of documents) {
      for (const type of ["keydown", "pointerdown"]) item.addEventListener(type, stopOnInput, true);
    }
    this.stopOpening = stop;
    check();
  }
  queueClosingRepair(update) {
    if (update.state.readOnly || !update.state.doc.toString().includes("copybox")) return;
    const doc = update.state.doc;
    const lines = /* @__PURE__ */ new Set();
    update.changes.iterChangedRanges((_fromA, _toA, fromB, toB) => {
      const last = doc.lineAt(toB).number;
      for (let line = doc.lineAt(fromB).number; line <= last; line++) {
        if (LOOSE_CLOSING.test(doc.line(line).text)) lines.add(line - 1);
      }
    });
    if (!lines.size) return;
    window.setTimeout(() => {
      if (update.view.state.doc !== doc) return;
      const editor = update.view.state.field(import_obsidian3.editorInfoField, false)?.editor;
      if (editor) repairClosingFences(editor, lines);
    });
  }
  pluginEnabled(id) {
    const plugins = this.app.plugins;
    return plugins?.enabledPlugins?.has(id) ?? false;
  }
  codeblockCustomizerEnabled() {
    return this.pluginEnabled(CODEBLOCK_CUSTOMIZER);
  }
  // The original plugin adds buttons of its own to the same callouts.
  calloutCopyButtonsEnabled() {
    return this.pluginEnabled(CALLOUT_COPY_BUTTONS);
  }
  insertBox(editor, text) {
    insertCopyBox(editor, text, this.settings.defaultIndent, this.codeblockCustomizerEnabled());
  }
  indentUnit() {
    const vault = this.app.vault;
    const useTab = vault.getConfig?.("useTab") ?? true;
    const tabSize = Number(vault.getConfig?.("tabSize") ?? 4);
    return useTab === false ? " ".repeat(tabSize || 4) : "	";
  }
  updateSetting(key, value) {
    this.settings[key] = value;
    if (DESIGN_KEYS.has(key) && this.settings.preset !== "custom") {
      this.settings.preset = "custom";
      this.onPresetChange?.();
    }
    this.saveSettings();
  }
  // Choosing a preset replaces the design settings and color overrides with its own.
  applyPreset(preset) {
    if (preset === "custom") {
      this.settings.preset = "custom";
    } else {
      Object.assign(this.settings, PRESETS[preset].settings, CLEARED_COLORS, { preset, palette: preset });
    }
    this.saveSettings();
  }
  saveSettings() {
    for (const box of this.rendered) box.applySettings();
    this.callouts.applySettings();
    const snapshot = { ...this.settings };
    this.saveQueue = this.saveQueue.then(async () => {
      try {
        await this.saveData(snapshot);
      } catch {
        new import_obsidian3.Notice("Copy Box \u306E\u8A2D\u5B9A\u3092\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002");
      }
    });
  }
  render(context, container, source, info, relativeLine = 0, sourceLine, live = false) {
    context.addChild(new CopyBoxRender(container, this, source, info, context.sourcePath, relativeLine, sourceLine, live));
  }
  showBoxMenu(event, render) {
    new import_obsidian3.Menu().addItem((item) => item.setTitle("\u7DE8\u96C6").setIcon("pencil").onClick(() => this.openEditModal(render))).addItem((item) => item.setTitle("\u4E0B\u306B\u30DC\u30C3\u30AF\u30B9\u3092\u8FFD\u52A0").setIcon("plus").onClick(() => {
      this.openAddModal((draft) => void this.editBox(render, (lines, box) => {
        const indent = continuationPrefix(box.match[1]);
        const level = indentLevel(box.match[3]);
        lines.splice(box.closing + 1, 0, ...boxLines(draft, indent, level, this.codeblockCustomizerEnabled()));
      }));
    })).addSeparator().addItem((item) => item.setTitle("\u524A\u9664").setIcon("trash-2").setWarning(true).onClick(() => {
      new CopyBoxDeleteModal(this.app, render.text, () => {
        void this.editBox(render, (lines, box) => deleteBox(lines, box));
      }).open();
    })).showAtMouseEvent(event);
  }
  openEditModal(render) {
    const initial = { text: render.text, title: boxTitle(render.fenceInfo), preset: boxPreset(render.fenceInfo) };
    new CopyBoxTextModal(this.app, "Copy Box \u3092\u7DE8\u96C6", initial, (draft) => {
      let info = "";
      void this.editBox(render, (lines, box) => {
        info = draft.title.trim() !== boxTitle(box.match[3]) ? setFenceTitle(box.match[3], draft.title) : box.match[3];
        if (draft.preset !== boxPreset(info)) info = setFencePreset(info, draft.preset);
        replaceBoxText(lines, box, draft.text, info);
      }).then((saved) => {
        if (saved) render.updateFenceOptions(info);
      });
    }, this.settings).open();
  }
  openAddModal(onSubmit) {
    new CopyBoxTextModal(this.app, "Copy Box \u3092\u8FFD\u52A0", { text: "", title: "", preset: "" }, (draft) => {
      if (!draft.text.trim()) return;
      onSubmit(draft);
    }, this.settings).open();
  }
  // Change the source of a rendered box: in the editor for Live Preview, in the file for reading view.
  async editBox(render, edit) {
    const apply = (lines, line) => {
      const box = line === null ? null : findSourceBox(lines, line, render.text);
      if (!box) return false;
      edit(lines, box);
      return true;
    };
    if (render.containerEl.closest(".markdown-embed")) {
      new import_obsidian3.Notice("\u57CB\u3081\u8FBC\u307F\u8868\u793A\u306E\u30DC\u30C3\u30AF\u30B9\u306F\u7DE8\u96C6\u3067\u304D\u307E\u305B\u3093\u3002\u5143\u306E\u30CE\u30FC\u30C8\u3067\u64CD\u4F5C\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    if (render.live) {
      const editorEl = render.containerEl.closest(".cm-editor");
      const widget = render.containerEl.closest(".cm-embed-block");
      const view = editorEl && import_view2.EditorView.findFromDOM(editorEl);
      const editor = view?.state.field(import_obsidian3.editorInfoField, false)?.editor;
      if (!view || !widget || !editor) {
        new import_obsidian3.Notice("\u30DC\u30C3\u30AF\u30B9\u306E\u4F4D\u7F6E\u3092\u7279\u5B9A\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u7DE8\u96C6\u30D3\u30E5\u30FC\u3067\u64CD\u4F5C\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        return false;
      }
      const line = view.state.doc.lineAt(view.posAtDOM(widget)).number - 1 + render.relativeLine;
      const before = editor.getValue();
      const lines = before.split("\n");
      if (!apply(lines, line)) {
        new import_obsidian3.Notice("\u30DC\u30C3\u30AF\u30B9\u306E\u4F4D\u7F6E\u3092\u7279\u5B9A\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u30CE\u30FC\u30C8\u304C\u5909\u66F4\u3055\u308C\u305F\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002");
        return false;
      }
      replaceChangedText(editor, before, lines.join("\n"));
      return true;
    }
    const sourceLine = render.sourceLine?.() ?? null;
    if (sourceLine === null) {
      new import_obsidian3.Notice("\u30DC\u30C3\u30AF\u30B9\u306E\u4F4D\u7F6E\u3092\u7279\u5B9A\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u7DE8\u96C6\u30D3\u30E5\u30FC\u3067\u64CD\u4F5C\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    return this.editSource(render.sourcePath, (lines) => apply(lines, sourceLine));
  }
  // Right-click on a list item or block in reading view to add a box below it.
  readingViewMenu(event) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const target = event.target;
    if (target.closest(".block-language-copybox, a, input, button, img, .internal-embed, .mod-frontmatter")) return;
    const view = this.app.workspace.getActiveViewOfType(import_obsidian3.MarkdownView);
    const file = view?.file;
    if (!view || !file || view.getMode() !== "preview" || !view.previewMode.containerEl.contains(target)) return;
    if (target.ownerDocument.getSelection()?.isCollapsed === false) return;
    let root = target.closest("div");
    while (root && !this.sections.has(root)) root = root.parentElement?.closest("div") ?? null;
    const context = root && this.sections.get(root);
    const section = root && context?.getSectionInfo(root);
    if (!root || !context || !section || context.sourcePath !== file.path) return;
    const item = target.closest("li[data-line]");
    let line;
    if (item && root.contains(item)) {
      line = section.lineStart + Number(item.dataset.line);
    } else if (!root.querySelector("li")) {
      line = section.lineEnd;
    } else {
      return;
    }
    const expected = section.text.split(LINE_ENDING)[line];
    event.preventDefault();
    new import_obsidian3.Menu().addItem((menuItem) => menuItem.setTitle("\u3053\u306E\u4E0B\u306B Copy Box \u3092\u8FFD\u52A0").setIcon("plus").onClick(() => {
      this.openAddModal((draft) => void this.editSource(file.path, (lines) => lines[line] === expected && insertBoxAfter(lines, line, draft, this.settings.defaultIndent, this.codeblockCustomizerEnabled())));
    })).showAtMouseEvent(event);
  }
  async editSource(path, edit) {
    const file = this.app.vault.getFileByPath(path);
    let applied = false;
    try {
      if (!file) throw new Error("File not found");
      await this.app.vault.process(file, (data) => {
        const { lines, eol } = splitSource(data);
        applied = edit(lines);
        return applied ? lines.join(eol) : data;
      });
    } catch {
      new import_obsidian3.Notice("\u30CE\u30FC\u30C8\u3092\u66F4\u65B0\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002");
      return false;
    }
    if (!applied) new import_obsidian3.Notice("\u30DC\u30C3\u30AF\u30B9\u306E\u4F4D\u7F6E\u3092\u7279\u5B9A\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u30CE\u30FC\u30C8\u304C\u5909\u66F4\u3055\u308C\u305F\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002");
    return applied;
  }
  async syncReadingBox(box) {
    const file = this.app.vault.getFileByPath(box.sourcePath);
    if (!file) return;
    try {
      this.applyReadingOptions(box, await this.app.vault.cachedRead(file));
    } catch {
    }
  }
  applyReadingOptions(box, markdown) {
    const lines = markdown.split(LINE_ENDING);
    const found = findSourceBox(lines, box.sourceLine?.() ?? -1, box.text);
    if (found) box.updateFenceOptions(found.match[3]);
  }
  syncLiveOptions(view) {
    const path = view.state.field(import_obsidian3.editorInfoField, false)?.file?.path;
    if (!path) return;
    const doc = view.state.doc;
    let lines = null;
    let boxes = null;
    for (const box of this.rendered) {
      if (box.sourcePath !== path || !view.contentDOM.contains(box.containerEl)) continue;
      const widget = box.containerEl.closest(".cm-embed-block");
      if (!widget) continue;
      const lineNumber = doc.lineAt(view.posAtDOM(widget)).number + box.relativeLine;
      const opening = lineNumber <= doc.lines ? FENCE_START.exec(doc.line(lineNumber).text) : null;
      if (opening) {
        box.updateFenceOptions(opening[3]);
        continue;
      }
      lines ?? (lines = doc.toString().split("\n"));
      boxes ?? (boxes = sourceBoxes(lines));
      const found = findSourceBox(lines, lineNumber - 1, box.text, boxes);
      if (found) box.updateFenceOptions(found.match[3]);
    }
  }
  async insertClipboard(editor) {
    const current = this.app.workspace.activeEditor;
    const file = current?.file;
    const previousText = editor.getValue();
    const from = editor.posToOffset(editor.getCursor("from"));
    const to = editor.posToOffset(editor.getCursor("to"));
    let text;
    try {
      const ownerWindow = window.activeWindow ?? window;
      text = (await ownerWindow.navigator.clipboard.readText()).trim();
    } catch {
      new import_obsidian3.Notice("\u30AF\u30EA\u30C3\u30D7\u30DC\u30FC\u30C9\u3092\u8AAD\u307F\u53D6\u308C\u307E\u305B\u3093\u3067\u3057\u305F\u3002");
      return;
    }
    const active = this.app.workspace.activeEditor;
    if (active?.editor !== editor || active.file !== file || editor.getValue() !== previousText || editor.posToOffset(editor.getCursor("from")) !== from || editor.posToOffset(editor.getCursor("to")) !== to) {
      new import_obsidian3.Notice("\u633F\u5165\u5148\u304C\u5909\u308F\u308A\u307E\u3057\u305F\u3002Copy Box \u306E\u30B3\u30DE\u30F3\u30C9\u3092\u518D\u5B9F\u884C\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return;
    }
    if (!text) {
      new import_obsidian3.Notice("\u30AF\u30EA\u30C3\u30D7\u30DC\u30FC\u30C9\u306B\u30C6\u30AD\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
      return;
    }
    this.insertBox(editor, text);
  }
};
var PREVIEW_TEXT = "\\\\server\\shared\\\u88FD\u9020\\||item_A*01.xlsx\nhttps://example.com/parts/item_A\n\u54C1\u756A AB-1234_5  \uFF08\u30B3\u30D4\u30FC\u6642\u306F\u5143\u306E\u7A7A\u767D\u30FB\u8A18\u53F7\u3092\u4FDD\u6301\u3057\u307E\u3059\uFF09";
var CopyBoxSettingTab = class extends import_obsidian3.PluginSettingTab {
  constructor(plugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }
  hide() {
    this.releasePreview();
    super.hide();
  }
  releasePreview() {
    this.preview?.unload();
    this.preview = void 0;
    this.plugin.onPresetChange = void 0;
  }
  display() {
    const { containerEl } = this;
    this.releasePreview();
    containerEl.empty();
    const previewHost = containerEl.createDiv({ cls: "copy-box-settings-preview" });
    previewHost.createDiv({ cls: "copy-box-settings-preview-label", text: "\u30D7\u30EC\u30D3\u30E5\u30FC" });
    this.preview = new CopyBoxRender(previewHost.createDiv(), this.plugin, PREVIEW_TEXT, " indent=0" + titleOptions("\u{1F4C1} \u30B5\u30F3\u30D7\u30EB\u306E\u30BF\u30A4\u30C8\u30EB"), "", 0);
    this.preview.load();
    new import_obsidian3.Setting(containerEl).setName("\u30C7\u30B6\u30A4\u30F3").setHeading();
    new import_obsidian3.Setting(containerEl).setName("\u30D7\u30EA\u30BB\u30C3\u30C8").setDesc("\u9078\u3076\u3068\u3001\u80CC\u666F\u30FB\u30A2\u30AF\u30BB\u30F3\u30C8\u30E9\u30A4\u30F3\u30FB\u5F71\u30FB\u67A0\u7DDA\u30FB\u89D2\u4E38\u3068\u5404\u8272\u3092\u30D7\u30EA\u30BB\u30C3\u30C8\u306E\u5024\u306B\u7F6E\u304D\u63DB\u3048\u307E\u3059\u3002\u9078\u3093\u3060\u3042\u3068\u3082\u500B\u5225\u306B\u5909\u66F4\u3067\u304D\u3001\u305D\u306E\u5834\u5408\u306F Custom \u306B\u306A\u308A\u307E\u3059\u3002").addDropdown((dropdown) => {
      for (const [key, preset] of Object.entries(PRESETS)) dropdown.addOption(key, preset.name);
      dropdown.addOption("custom", "Custom\uFF08\u500B\u5225\u8A2D\u5B9A\uFF09");
      dropdown.setValue(this.plugin.settings.preset).onChange((value) => {
        this.plugin.applyPreset(value);
        if (value !== "custom") this.display();
      });
      this.plugin.onPresetChange = () => dropdown.setValue(this.plugin.settings.preset);
    });
    new import_obsidian3.Setting(containerEl).setName("\u80CC\u666F").setHeading();
    new import_obsidian3.Setting(containerEl).setName("\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u80CC\u666F").addToggle((toggle) => toggle.setValue(this.plugin.settings.gradient).onChange((value) => this.plugin.updateSetting("gradient", value)));
    this.addColorSetting("gradientStart", "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u306E\u958B\u59CB\u8272");
    this.addColorSetting("gradientEnd", "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u306E\u7D42\u4E86\u8272");
    new import_obsidian3.Setting(containerEl).setName("\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u306E\u89D2\u5EA6").setDesc("0\u301C360 \u5EA6\uFF08\u521D\u671F\u5024 135 \u5EA6\uFF09").addSlider((slider) => slider.setLimits(0, 360, 5).setValue(this.plugin.settings.gradientAngle).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("gradientAngle", value)));
    this.addColorSetting("background", "\u80CC\u666F\u8272", "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u80CC\u666F\u304C\u30AA\u30D5\u306E\u3068\u304D\u306B\u4F7F\u3044\u307E\u3059\u3002");
    this.addColorSetting("color", "\u6587\u5B57\u8272");
    new import_obsidian3.Setting(containerEl).setName("\u30A2\u30AF\u30BB\u30F3\u30C8\u30E9\u30A4\u30F3").setHeading();
    new import_obsidian3.Setting(containerEl).setName("\u5DE6\u5074\u306E\u30A2\u30AF\u30BB\u30F3\u30C8\u30E9\u30A4\u30F3").addToggle((toggle) => toggle.setValue(this.plugin.settings.accent).onChange((value) => this.plugin.updateSetting("accent", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30E9\u30A4\u30F3\u306E\u8272\u306E\u7A2E\u985E").addDropdown((dropdown) => dropdown.addOption("solid", "\u5358\u8272").addOption("gradient", "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3").setValue(this.plugin.settings.accentGradient ? "gradient" : "solid").onChange((value) => this.plugin.updateSetting("accentGradient", value === "gradient")));
    this.addColorSetting("accentColor", "\u30E9\u30A4\u30F3\u306E\u8272", "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u306E\u3068\u304D\u306F\u4E0A\u7AEF\u306E\u8272\u3067\u3059\u3002");
    this.addColorSetting("accentEndColor", "\u30E9\u30A4\u30F3\u306E\u7D42\u4E86\u8272", "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u306E\u3068\u304D\u306E\u4E0B\u7AEF\u306E\u8272\u3067\u3059\u3002");
    new import_obsidian3.Setting(containerEl).setName("\u30E9\u30A4\u30F3\u306E\u5E45").setDesc("1\u301C8 px\uFF08\u521D\u671F\u5024 3 px\uFF09").addSlider((slider) => slider.setLimits(1, 8, 1).setValue(this.plugin.settings.accentWidth).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("accentWidth", value)));
    new import_obsidian3.Setting(containerEl).setName("\u5F71\u3068\u67A0\u7DDA").setHeading();
    new import_obsidian3.Setting(containerEl).setName("\u5F71").addDropdown((dropdown) => dropdown.addOption("none", "\u306A\u3057").addOption("weak", "\u5F31\u3044").addOption("medium", "\u4E2D\u7A0B\u5EA6").addOption("strong", "\u5F37\u3044").setValue(this.plugin.settings.shadow).onChange((value) => this.plugin.updateSetting("shadow", value)));
    new import_obsidian3.Setting(containerEl).setName("\u67A0\u7DDA").addToggle((toggle) => toggle.setValue(this.plugin.settings.border).onChange((value) => this.plugin.updateSetting("border", value)));
    this.addColorSetting("borderColor", "\u67A0\u7DDA\u8272", "\u67A0\u7DDA\u3092\u30AA\u30F3\u306B\u3059\u308B\u3068\u3001\u9078\u3093\u3060\u8272\u304C\u9069\u7528\u3055\u308C\u307E\u3059\u3002");
    new import_obsidian3.Setting(containerEl).setName("\u89D2\u4E38").setDesc("0\u301C32 px").addSlider((slider) => slider.setLimits(0, 32, 1).setValue(this.plugin.settings.radius).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("radius", value)));
    new import_obsidian3.Setting(containerEl).setName("\u6587\u5B57\u3068\u4F59\u767D").setHeading();
    new import_obsidian3.Setting(containerEl).setName("\u6587\u5B57\u30B5\u30A4\u30BA").setDesc("8\u301C48 px \u306E\u6574\u6570\u3092\u6307\u5B9A\u3067\u304D\u307E\u3059\u3002\u7A7A\u6B04\u306A\u3089\u672C\u6587\u306B\u5408\u308F\u305B\u307E\u3059\u3002").addText((input) => {
      input.setPlaceholder("\u672C\u6587\u3068\u540C\u3058").setValue(this.plugin.settings.fontSize).onChange((raw) => {
        const value = raw.trim();
        const accepted = !value || /^\d{1,2}$/.test(value) && Number(value) >= 8 && Number(value) <= 48;
        input.inputEl.toggleClass("copy-box-invalid", !accepted);
        input.inputEl.setAttribute("aria-invalid", String(!accepted));
        if (accepted) this.plugin.updateSetting("fontSize", value);
      });
    });
    new import_obsidian3.Setting(containerEl).setName("\u30DC\u30C3\u30AF\u30B9\u5185\u306E\u4F59\u767D").setDesc("0\u301C32 px").addSlider((slider) => slider.setLimits(0, 32, 1).setValue(this.plugin.settings.padding).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("padding", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30DC\u30C3\u30AF\u30B9\u5916\u5074\u306E\u4E0A\u4E0B\u4F59\u767D").setDesc("0\u301C32 px").addSlider((slider) => slider.setLimits(0, 32, 1).setValue(this.plugin.settings.outerMargin).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("outerMargin", value)));
    new import_obsidian3.Setting(containerEl).setName("\u914D\u7F6E\u3068\u64CD\u4F5C").setHeading();
    new import_obsidian3.Setting(containerEl).setName("1\u6BB5\u3042\u305F\u308A\u306E\u30A4\u30F3\u30C7\u30F3\u30C8\u5E45").setDesc("4\u301C64 px").addSlider((slider) => slider.setLimits(4, 64, 1).setValue(this.plugin.settings.indentWidth).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("indentWidth", value)));
    new import_obsidian3.Setting(containerEl).setName("\u65B0\u3057\u3044\u30DC\u30C3\u30AF\u30B9\u306E\u30A4\u30F3\u30C7\u30F3\u30C8").setDesc("\u30B3\u30DE\u30F3\u30C9\u3067\u4F5C\u308B\u30DC\u30C3\u30AF\u30B9\u306E\u6BB5\u6570\u3067\u3059\u30020\u301C10\u6BB5\u3002\u4F5C\u6210\u5F8C\u306F Tab / Shift+Tab \u3067\u5909\u66F4\u3067\u304D\u307E\u3059\u3002").addSlider((slider) => slider.setLimits(0, 10, 1).setValue(this.plugin.settings.defaultIndent).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("defaultIndent", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30B3\u30D4\u30FC\u30A2\u30A4\u30B3\u30F3").addDropdown((dropdown) => dropdown.addOption("always", "\u5E38\u306B\u8868\u793A").addOption("hover", "\u30DE\u30A6\u30B9\u30DB\u30D0\u30FC\u6642\u306B\u8868\u793A").setValue(this.plugin.settings.iconOnHover ? "hover" : "always").onChange((value) => this.plugin.updateSetting("iconOnHover", value === "hover")));
    new import_obsidian3.Setting(containerEl).setName("\u30DC\u30C3\u30AF\u30B9\u5168\u4F53\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u30B3\u30D4\u30FC").addToggle((toggle) => toggle.setValue(this.plugin.settings.clickToCopy).onChange((value) => this.plugin.updateSetting("clickToCopy", value)));
    new import_obsidian3.Setting(containerEl).setName("\u5206\u5272\u30B3\u30D4\u30FC\u306E\u533A\u5207\u308A\u8A18\u53F7").setDesc("\u672C\u6587\u306E\u884C\u3092\u3053\u306E\u8A18\u53F7\u3067\u533A\u5207\u308B\u3068\u3001\u533A\u5207\u3063\u305F\u90E8\u5206\u3054\u3068\u306B\u30AF\u30EA\u30C3\u30AF\u3067\u30B3\u30D4\u30FC\u3067\u304D\u307E\u3059\u3002\u30B3\u30D4\u30FC\u30DC\u30BF\u30F3\u3067\u306F\u533A\u5207\u308A\u8A18\u53F7\uFF08\u524D\u5F8C\u306E\u7A7A\u767D\u3092\u542B\u3080\uFF09\u3092\u9664\u3044\u305F\u5168\u4F53\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3059\u3002\u7A7A\u6B04\u3067\u5206\u5272\u3057\u307E\u305B\u3093\u3002").addText((input) => input.setPlaceholder("\u5206\u5272\u3057\u306A\u3044").setValue(this.plugin.settings.separator).onChange((value) => this.plugin.updateSetting("separator", value.trim())));
    new import_obsidian3.Setting(containerEl).setName("Markdown \u306E\u4E00\u90E8\u3092\u8868\u793A\u306B\u53CD\u6620").setDesc("**\u592A\u5B57**\u3001`\u30B3\u30FC\u30C9`\u3001\u884C\u982D\u306E\u300C- \u300D\u306E\u7B87\u6761\u66F8\u304D\u3001\u300C# \u300D\u306E\u898B\u51FA\u3057\u3092\u8868\u793A\u306B\u53CD\u6620\u3057\u307E\u3059\u3002\\ \u3084\u5358\u72EC\u306E * _ \u306F\u305D\u306E\u307E\u307E\u8868\u793A\u3057\u307E\u3059\u3002\u30B3\u30D4\u30FC\u3059\u308B\u5185\u5BB9\u306F\u66F8\u3044\u305F\u3068\u304A\u308A\u306E\u30C6\u30AD\u30B9\u30C8\u3067\u3059\u3002").addToggle((toggle) => toggle.setValue(this.plugin.settings.markdown).onChange((value) => this.plugin.updateSetting("markdown", value)));
    new import_obsidian3.Setting(containerEl).setName("\u9577\u3044\u30DC\u30C3\u30AF\u30B9\u3092\u6298\u308A\u305F\u305F\u3080\u884C\u6570").setDesc("\u3053\u306E\u884C\u6570\u3092\u8D85\u3048\u308B\u30DC\u30C3\u30AF\u30B9\u306F\u5148\u982D\u3060\u3051\u3092\u8868\u793A\u3057\u3001\u300C\u3059\u3079\u3066\u8868\u793A\u300D\u3067\u5C55\u958B\u3057\u307E\u3059\u30020 \u3067\u6298\u308A\u305F\u305F\u307F\u307E\u305B\u3093\u3002").addSlider((slider) => slider.setLimits(0, 100, 1).setValue(this.plugin.settings.collapseLines).setDynamicTooltip().onChange((value) => this.plugin.updateSetting("collapseLines", value)));
    this.addCalloutColorSettings();
    this.addCalloutSettings();
  }
  addCalloutColorSettings() {
    const { containerEl, plugin } = this;
    new import_obsidian3.Setting(containerEl).setName("\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u8272").setHeading();
    this.addColorSetting(
      "calloutColor",
      "\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u8272",
      "\u30BF\u30A4\u30C8\u30EB\u3068\u30A2\u30A4\u30B3\u30F3\u3092\u3053\u306E\u8272\u306B\u3001\u80CC\u666F\u3092\u3053\u306E\u8272\u306E\u8584\u3044\u8272\u306B\u3057\u307E\u3059\u3002\u30B3\u30D4\u30FC\u6A5F\u80FD\u304C\u30AA\u30D5\u3067\u3082\u9069\u7528\u3055\u308C\u307E\u3059\u3002"
    );
    new import_obsidian3.Setting(containerEl).setName("\u8272\u3092\u5909\u3048\u308B\u7A2E\u985E").setDesc("\u30AB\u30F3\u30DE\u307E\u305F\u306F\u300C\u3001\u300D\u3067\u533A\u5207\u308A\u307E\u3059\u3002\u4F8B\u3048\u3070 note \u3068\u3059\u308B\u3068\u3001note \u3060\u3051\u8272\u3092\u5909\u3048\u307E\u3059\u3002\u7A7A\u6B04\u306A\u3089\u3059\u3079\u3066\u304C\u5BFE\u8C61\u3067\u3059\u3002").addText((input) => input.setPlaceholder("\u3059\u3079\u3066").setValue(plugin.settings.calloutColorTypes).onChange((value) => plugin.updateSetting("calloutColorTypes", value)));
  }
  addCalloutSettings() {
    const { containerEl, plugin } = this;
    const heading2 = new import_obsidian3.Setting(containerEl).setName("\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u30B3\u30D4\u30FC").setHeading();
    if (plugin.calloutCopyButtonsEnabled()) {
      heading2.setDesc("Callout Copy Buttons \u30D7\u30E9\u30B0\u30A4\u30F3\u3082\u6709\u52B9\u306B\u306A\u3063\u3066\u3044\u307E\u3059\u3002\u30DC\u30BF\u30F3\u304C\u4E8C\u91CD\u306B\u8868\u793A\u3055\u308C\u308B\u305F\u3081\u3001\u3069\u3061\u3089\u304B\u4E00\u65B9\u3092\u7121\u52B9\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
    new import_obsidian3.Setting(containerEl).setName("\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u30B3\u30D4\u30FC\u6A5F\u80FD").setDesc("\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u53F3\u4E0A\u306B\u30B3\u30D4\u30FC\u30DC\u30BF\u30F3\u3092\u8868\u793A\u3057\u307E\u3059\u3002\u5165\u308C\u5B50\u306E\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306B\u3082\u305D\u308C\u305E\u308C\u8868\u793A\u3057\u307E\u3059\u3002").addToggle((toggle) => toggle.setValue(plugin.settings.calloutEnabled).onChange((value) => plugin.updateSetting("calloutEnabled", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30B3\u30D4\u30FC\u5F62\u5F0F").setDesc("\u300C\u672C\u6587\u306E\u307F\u300D\u300C\u30BF\u30A4\u30C8\u30EB\u3068\u672C\u6587\u300D\u306F > \u3068 [!\u7A2E\u985E] \u3092\u9664\u304D\u3001\u30EA\u30F3\u30AF\u3084\u8868\u306A\u3069\u306E\u66F8\u304D\u65B9\u306F\u305D\u306E\u307E\u307E\u30B3\u30D4\u30FC\u3057\u307E\u3059\u3002\u300C\u30D7\u30EC\u30FC\u30F3\u30C6\u30AD\u30B9\u30C8\u300D\u306F\u8A18\u6CD5\u3092\u9664\u3044\u305F\u672C\u6587\u306E\u6587\u5B57\u3060\u3051\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3059\u3002").addDropdown((dropdown) => dropdown.addOptions(CALLOUT_FORMATS).setValue(plugin.settings.calloutFormat).onChange((value) => plugin.updateSetting("calloutFormat", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30DC\u30BF\u30F3\u306E\u8868\u793A\u65B9\u6CD5").setDesc("\u300C\u30DE\u30A6\u30B9\u30DB\u30D0\u30FC\u6642\u306E\u307F\u8868\u793A\u300D\u3067\u3082\u3001\u30DB\u30D0\u30FC\u3067\u304D\u306A\u3044\u7AEF\u672B\u3067\u306F\u5E38\u306B\u8868\u793A\u3057\u307E\u3059\u3002").addDropdown((dropdown) => dropdown.addOption("always", "\u5E38\u306B\u8868\u793A").addOption("hover", "\u30DE\u30A6\u30B9\u30DB\u30D0\u30FC\u6642\u306E\u307F\u8868\u793A").addOption("hidden", "\u975E\u8868\u793A").setValue(plugin.settings.calloutVisibility).onChange((value) => plugin.updateSetting("calloutVisibility", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30DC\u30BF\u30F3\u306E\u5185\u5BB9").addDropdown((dropdown) => dropdown.addOption("icon", "\u30A2\u30A4\u30B3\u30F3\u306E\u307F").addOption("icon-text", "\u30A2\u30A4\u30B3\u30F3\uFF0B\u300C\u30B3\u30D4\u30FC\u300D\u306E\u6587\u5B57").setValue(plugin.settings.calloutButtonStyle).onChange((value) => plugin.updateSetting("calloutButtonStyle", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30B3\u30D4\u30FC\u6210\u529F\u6642\u306E\u30C1\u30A7\u30C3\u30AF\u30DE\u30FC\u30AF").setDesc("\u30B3\u30D4\u30FC\u306B\u6210\u529F\u3059\u308B\u3068\u3001\u30A2\u30A4\u30B3\u30F3\u3092\u7D04 1.5 \u79D2\u9593\u30C1\u30A7\u30C3\u30AF\u30DE\u30FC\u30AF\u306B\u5909\u3048\u307E\u3059\u3002").addToggle((toggle) => toggle.setValue(plugin.settings.calloutCheckmark).onChange((value) => plugin.updateSetting("calloutCheckmark", value)));
    new import_obsidian3.Setting(containerEl).setName("\u30B3\u30D4\u30FC\u5B8C\u4E86\u901A\u77E5").setDesc("\u30B3\u30D4\u30FC\u306B\u6210\u529F\u3059\u308B\u3068\u300C\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F\u300D\u3068\u901A\u77E5\u3057\u307E\u3059\u3002\u30AA\u30D5\u306B\u3057\u3066\u3082\u3001\u5931\u6557\u3057\u305F\u3068\u304D\u306F\u901A\u77E5\u3057\u307E\u3059\u3002").addToggle((toggle) => toggle.setValue(plugin.settings.calloutNotice).onChange((value) => plugin.updateSetting("calloutNotice", value)));
    new import_obsidian3.Setting(containerEl).setName("\u5BFE\u8C61\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306E\u7A2E\u985E").addDropdown((dropdown) => dropdown.addOption("all", "\u3059\u3079\u3066").addOption("include", "\u6307\u5B9A\u3057\u305F\u7A2E\u985E\u306E\u307F").addOption("exclude", "\u6307\u5B9A\u3057\u305F\u7A2E\u985E\u3092\u9664\u304F").setValue(plugin.settings.calloutTypeFilter).onChange((value) => plugin.updateSetting("calloutTypeFilter", value)));
    new import_obsidian3.Setting(containerEl).setName("\u7A2E\u985E\u306E\u6307\u5B9A").setDesc("\u30AB\u30F3\u30DE\u307E\u305F\u306F\u300C\u3001\u300D\u3067\u533A\u5207\u308A\u307E\u3059\u3002\u30AB\u30B9\u30BF\u30E0\u306E\u7A2E\u985E\u3082\u6307\u5B9A\u3067\u304D\u307E\u3059\u3002tip \u3068 hint \u306E\u3088\u3046\u306A\u6A19\u6E96\u306E\u5225\u540D\u306F\u540C\u3058\u7A2E\u985E\u3068\u3057\u3066\u6271\u3044\u307E\u3059\u3002\u7A7A\u6B04\u306A\u3089\u3059\u3079\u3066\u304C\u5BFE\u8C61\u3067\u3059\u3002").addText((input) => input.setPlaceholder("note, tip, my-callout").setValue(plugin.settings.calloutTypes).onChange((value) => plugin.updateSetting("calloutTypes", value)));
  }
  addColorSetting(key, name2, description = "\u8272\u898B\u672C\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u8272\u3092\u9078\u3073\u307E\u3059\u3002") {
    const setting = new import_obsidian3.Setting(this.containerEl).setName(name2).setDesc(description);
    let picker;
    let reset;
    let updatingSwatch = false;
    setting.addColorPicker((component) => {
      picker = component.setValueRgb(this.readSwatchColor(key)).onChange((value) => {
        if (updatingSwatch) return;
        this.plugin.updateSetting(key, value);
        reset.setDisabled(false);
      });
      setting.controlEl.querySelector('input[type="color"]')?.setAttribute("aria-label", name2);
    }).addButton((button) => {
      reset = button.setButtonText("\u65E2\u5B9A\u306B\u623B\u3059").setTooltip(name2 + (key === "calloutColor" ? "\u3092\u30C6\u30FC\u30DE\u306E\u8272\u306B\u623B\u3059" : "\u3092\u30D7\u30EA\u30BB\u30C3\u30C8\u30FB\u30C6\u30FC\u30DE\u306E\u8272\u306B\u623B\u3059")).setDisabled(!this.plugin.settings[key]).onClick(() => {
        this.plugin.updateSetting(key, "");
        updatingSwatch = true;
        picker.setValueRgb(this.readSwatchColor(key));
        updatingSwatch = false;
        reset.setDisabled(true);
      });
    });
  }
  // The color in use now: the setting, or the preset or theme color it falls back to.
  currentColor(key) {
    if (key === "calloutColor" && this.plugin.settings.calloutColor) return this.plugin.settings.calloutColor;
    const isCallout = key === "calloutColor";
    const sample = this.containerEl.createDiv({
      cls: isCallout ? "callout" : "copy-box",
      attr: { hidden: "", ...isCallout && { "data-callout": "note" } }
    });
    if (!isCallout) applyBoxStyle(sample, this.plugin.settings);
    const color = this.containerEl.ownerDocument.defaultView?.getComputedStyle(sample).getPropertyValue(isCallout ? "--callout-color" : COLOR_VARIABLES[key][1]).trim();
    sample.remove();
    return color && /^\d/.test(color) ? "rgb(" + color + ")" : color;
  }
  readSwatchColor(key) {
    const doc = this.containerEl.ownerDocument;
    const color = this.currentColor(key);
    const canvas = doc.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context || !color) return { r: 0, g: 0, b: 0 };
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return { r, g, b };
  }
};
