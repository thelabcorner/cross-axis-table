import { describe, expect, it } from "vitest"
import { matchesQuery, nextCell, routePath, sameCell, visibleCell } from "../src/cross-axis/model"
const rows=["r1","r2"], cols=["a","b"], first={rowId:"r1",columnId:"a"}, last={rowId:"r2",columnId:"b"}
describe("cross-axis model",()=>{
  it("clamps keyboard navigation and supports document edges",()=>{
    expect(nextCell(first,rows,cols,"ArrowLeft")).toEqual(first)
    expect(nextCell(first,rows,cols,"ArrowDown")).toEqual({rowId:"r2",columnId:"a"})
    expect(nextCell(first,rows,cols,"End",true)).toEqual(last)
    expect(nextCell(last,rows,cols,"Home",true)).toEqual(first)
    expect(nextCell(last,rows,cols,"End")).toEqual(last)
    expect(nextCell(first,[],cols,"ArrowDown")).toBeNull()
    expect(nextCell(first,rows,cols,"Tab")).toBeNull()
  })
  it("uses stable identities and rejects hidden intersections",()=>{
    expect(sameCell(first,{...first})).toBe(true)
    expect(sameCell(first,last)).toBe(false)
    expect(visibleCell(first,["r2"],cols)).toBeNull()
    expect(visibleCell(first,rows,["b"])).toBeNull()
    expect(visibleCell(first,rows,cols)).toEqual(first)
  })
  it("filters across fields with literal multi-term matching",()=>{
    expect(matchesQuery(["API gateway",64.8,null],"GATE 64.8")).toBe(true)
    expect(matchesQuery(["API gateway",64.8],"gateway degraded")).toBe(false)
    expect(matchesQuery([null,false,0],"false 0")).toBe(true)
    expect(matchesQuery([]," ")).toBe(true)
  })
  it("produces a deterministic orthogonal route",()=>{
    expect(routePath({x:100,y:95},{x:240,y:40},116,7)).toBe("M100 95 H116 V7 H240 V40")
  })
})