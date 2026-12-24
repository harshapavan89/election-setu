/**
 * Demo geography for the sign-up wizard.
 *
 * Enough of a tree to exercise the cascading selects and the two escape
 * hatches the help screen promises — "My village is not in the list" and
 * "My number is not listed". The API serves the real lists.
 */

export interface Mandal {
  name: string;
  villages: string[];
}

export interface District {
  name: string;
  mandals: Mandal[];
  /** Local-body constituency numbers, for MPTC and ZPTC posts. */
  constituencies: string[];
}

export interface State {
  name: string;
  districts: District[];
}

export const states: State[] = [
  {
    name: "Telangana",
    districts: [
      {
        name: "Rangareddy",
        constituencies: ["1", "2", "3", "4"],
        mandals: [
          { name: "Shamshabad", villages: ["Satamrai", "Kothwalguda", "Palmakula"] },
          { name: "Maheshwaram", villages: ["Tukkuguda", "Mankhal", "Sriramnagar"] },
        ],
      },
      {
        name: "Medchal-Malkajgiri",
        constituencies: ["1", "2", "3"],
        mandals: [
          { name: "Shamirpet", villages: ["Aliabad", "Turkapally", "Majeedpally"] },
          { name: "Keesara", villages: ["Ghatkesar", "Yadagarpally", "Rampally"] },
        ],
      },
    ],
  },
  {
    name: "Andhra Pradesh",
    districts: [
      {
        name: "Guntur",
        constituencies: ["1", "2", "3", "4", "5"],
        mandals: [
          { name: "Tenali", villages: ["Burripalem", "Kolakaluru", "Sangam Jagarlamudi"] },
          { name: "Ponnur", villages: ["Chebrolu", "Vallabharaopalem"] },
        ],
      },
      {
        name: "Krishna",
        constituencies: ["1", "2", "3"],
        mandals: [
          { name: "Gudivada", villages: ["Pedaparupudi", "Gudlavalleru"] },
          { name: "Nuzvid", villages: ["Agiripalli", "Musunuru"] },
        ],
      },
    ],
  },
];

/** The sentinel a select uses for "not in the list". */
export const OTHER = "__other__";
